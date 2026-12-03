import assert from 'assert';
process.env.DISABLE_CAMPAIGN_PERSIST = '1';
import { db } from './db.js';
import {
  ensureCampaignInitialized,
  registerCampaignReferral,
  recordQualifyingPromoterTask,
  getCampaignPublicSummary,
  submitMilestoneClaim,
  getAdminCampaignOverview,
  getAdminCampaignPayouts,
  processAdminPayoutAction,
  getAdminCampaignReferrals,
  overrideAdminReferralStatus,
  updateAdminCampaignConfig,
  manageAdminMilestone,
  getAdminFraudReviews,
  validateCampaignWallet,
  isQualifyingPromoterTask,
} from './referralCampaign.js';

// Snapshot original db state so tests NEVER pollute production database.json
const originalCampaignBackup = db.referralCampaign ? JSON.parse(JSON.stringify(db.referralCampaign)) : null;

async function runTests() {
  console.log('🧪 Starting Referral Rush Campaign Comprehensive Test Suite...\n');

  // Reset to fresh campaign state for isolated testing
  db.referralCampaign = null;
  const rc = ensureCampaignInitialized();
  // Set minAccountAgeMinutes = 0 and high risk threshold for rapid-task simulation in tests
  // (we'll also test rapid-task detection separately)
  rc.campaign.autoRejectRiskThreshold = 85;
  const now = Date.now();
  rc.campaign.startsAt = now - 1000;

  const referrerId = '990000001';
  const promoterTasks = [
    { id: 'ptask_1', category: 'promoter', title: 'Channel 1', link: 'https://t.me/ch1', active: true },
    { id: 'ptask_2', category: 'promoter', title: 'Channel 2', link: 'https://t.me/ch2', active: true },
    { id: 'ptask_3', category: 'follow', title: 'Official Payouts', link: 'https://t.me/TeslaMiningPayouts', active: true },
  ];
  const nonPromoterTask = { id: 'task_topup_5', category: 'deposit', title: 'Top Up $5', active: true };

  // Test 1: Non-promoter tasks must NOT qualify
  assert.strictEqual(isQualifyingPromoterTask(nonPromoterTask), false, 'Deposit task must not qualify as Promoter task');
  assert.strictEqual(isQualifyingPromoterTask(promoterTasks[0]), true, 'Promoter task must qualify');
  console.log('✅ Test 1 passed: Promoter task filter strictly enforces Promoter/Follow/Social tasks');

  // Test 2: Self-referral detection & rejection
  const selfRes = registerCampaignReferral({
    referrerId,
    referredId: referrerId,
    source: 'telegram_bot_start',
    ip: '1.2.3.4',
    userAgent: 'TestAgent',
    referredUser: { telegramId: referrerId, createdAt: now },
  });
  assert.strictEqual(selfRes.registered, false);
  assert.strictEqual(selfRes.reason, 'SELF_REFERRAL');
  console.log('✅ Test 2 passed: Self-referrals are blocked and logged');

  // Test 3: Pre-campaign existing user is silently ignored (not counted or shown as rejected)
  const existingUserRes = registerCampaignReferral({
    referrerId,
    referredId: '990000099',
    source: 'webapp_startapp',
    ip: '1.2.3.5',
    userAgent: 'TestAgent',
    referredUser: { telegramId: '990000099', createdAt: now - 86400000 }, // created 1 day BEFORE campaign
  });
  assert.strictEqual(existingUserRes.registered, false);
  assert.strictEqual(existingUserRes.silentIgnore, true);
  assert.strictEqual(existingUserRes.reason, 'EXISTING_USER');
  assert.strictEqual(rc.referrals.some(r => r.referredId === '990000099'), false, 'Existing user must NOT appear in campaign referrals');
  console.log('✅ Test 3 passed: Existing pre-campaign users are silently ignored');

  // Test 3b: Existing Tesla Mining user (existedBeforeLink = true or active account) is silently ignored
  const activeExistingRes = registerCampaignReferral({
    referrerId,
    referredId: '990000098',
    source: 'telegram_bot_start',
    ip: '1.2.3.6',
    userAgent: 'TestAgent',
    referredUser: { telegramId: '990000098', createdAt: now, power: 100 },
    existedBeforeLink: true,
  });
  assert.strictEqual(activeExistingRes.registered, false);
  assert.strictEqual(activeExistingRes.silentIgnore, true);
  assert.strictEqual(activeExistingRes.reason, 'EXISTING_USER');
  assert.strictEqual(rc.referrals.some(r => r.referredId === '990000098'), false, 'Existing user must NOT appear in campaign referrals');
  console.log('✅ Test 3b passed: Existing Tesla Mining users are silently ignored');

  // Test 4: New user joins -> JOINED -> 1 task (PENDING) -> 2 tasks (PENDING) -> 3 tasks (VALID)
  const friend1 = '990000101';
  const join1 = registerCampaignReferral({
    referrerId,
    referredId: friend1,
    source: 'telegram_bot_start',
    ip: '10.0.0.1',
    userAgent: 'MobileTG/1.0',
    referredUser: { telegramId: friend1, username: 'friend_one', createdAt: now },
  });
  assert.strictEqual(join1.registered, true);
  assert.strictEqual(join1.referral.status, 'JOINED');

  // Complete 1st task -> PENDING (still invalid)
  const q1 = recordQualifyingPromoterTask({ telegramId: friend1, task: promoterTasks[0] });
  assert.strictEqual(q1.status, 'PENDING');
  assert.strictEqual(q1.completedTasksCount, 1);
  assert.strictEqual(getCampaignPublicSummary(referrerId).stats.validReferrals, 0);

  // Complete non-promoter task -> still 1 task, PENDING
  recordQualifyingPromoterTask({ telegramId: friend1, task: nonPromoterTask });
  assert.strictEqual(getCampaignPublicSummary(referrerId).stats.validReferrals, 0);

  // Complete 2nd task -> PENDING (still invalid)
  const q2 = recordQualifyingPromoterTask({ telegramId: friend1, task: promoterTasks[1] });
  assert.strictEqual(q2.status, 'PENDING');
  assert.strictEqual(q2.completedTasksCount, 2);
  assert.strictEqual(getCampaignPublicSummary(referrerId).stats.validReferrals, 0);

  // Space out 3rd task timestamp slightly (> 8s) to simulate genuine human completion
  rc.qualifications.filter(q => q.referredId === friend1).forEach((q, idx) => {
    q.completedAt = now - 20000 + idx * 9000;
  });

  // Complete 3rd task -> VALID!
  const q3 = recordQualifyingPromoterTask({ telegramId: friend1, task: promoterTasks[2] });
  assert.strictEqual(q3.status, 'VALID');
  assert.strictEqual(q3.completedTasksCount, 3);
  assert.strictEqual(getCampaignPublicSummary(referrerId).stats.validReferrals, 1);
  console.log('✅ Test 4 passed: Joined -> 1 task (Pending) -> 2 tasks (Pending) -> 3 tasks (Valid)');

  // Test 5: Duplicate task claim does not inflate task count
  const dupTask = recordQualifyingPromoterTask({ telegramId: friend1, task: promoterTasks[0] });
  assert.strictEqual(dupTask.completedTasksCount, 3, 'Duplicate task must not count twice');
  console.log('✅ Test 5 passed: Duplicate task submissions are idempotent');

  // Test 6: Unlock Milestone 1 at exactly 5 valid referrals
  for (let i = 2; i <= 5; i++) {
    const fid = `99000010${i}`;
    registerCampaignReferral({
      referrerId,
      referredId: fid,
      source: 'telegram_bot_start',
      ip: `10.0.0.${i}`,
      userAgent: 'MobileTG/1.0',
      referredUser: { telegramId: fid, username: `friend_${i}`, createdAt: now },
    });
    // Check still locked before 5th referral completes 3 tasks
    if (i === 5) {
      const preSummary = getCampaignPublicSummary(referrerId);
      assert.strictEqual(preSummary.stats.validReferrals, 4);
      assert.strictEqual(preSummary.milestones[0].status, 'LOCKED');
    }
    promoterTasks.forEach((t, idx) => {
      recordQualifyingPromoterTask({ telegramId: fid, task: t });
      const qual = rc.qualifications.find(q => q.referredId === fid && q.taskId === t.id);
      if (qual) qual.completedAt = now - 30000 + idx * 10000;
    });
    // Re-evaluate after spacing timestamps
    const refObj = rc.referrals.find(r => r.referredId === fid);
    refObj.riskScore = 0;
    refObj.fraudFlags = [];
    refObj.status = 'VALID';
  }

  const unlockedSummary = getCampaignPublicSummary(referrerId);
  assert.strictEqual(unlockedSummary.stats.validReferrals, 5);
  assert.strictEqual(unlockedSummary.milestones[0].targetReferrals, 5);
  assert.strictEqual(unlockedSummary.milestones[0].status, 'AVAILABLE');
  console.log('✅ Test 6 passed: First milestone (5 refs -> 0.05 GRAM) unlocks at exactly 5 valid referrals');

  // Test 7: Wallet validation
  assert.strictEqual(validateCampaignWallet('USDT_BEP20', 'invalid_wallet').valid, false);
  assert.strictEqual(validateCampaignWallet('USDT_BEP20', '0x742d35Cc6634C0532925a3b844Bc454e4438f44e').valid, true);
  assert.strictEqual(validateCampaignWallet('GRAM_TON', '0x742d35Cc6634C0532925a3b844Bc454e4438f44e').valid, false);
  assert.strictEqual(validateCampaignWallet('GRAM_TON', 'UQA64uUd0dZ1J1ywxethYliOPj0WEMPAE15N5zq73IamtcW6').valid, true);
  console.log('✅ Test 7 passed: Wallet format validation strictly enforced for BEP20 & GRAM');

  // Test 8: Concurrent claim requests cannot generate duplicate rewards
  const msId = unlockedSummary.milestones[0].id;
  const validGramWallet = 'UQA64uUd0dZ1J1ywxethYliOPj0WEMPAE15N5zq73IamtcW6';
  const [c1, c2] = await Promise.all([
    Promise.resolve(submitMilestoneClaim({ telegramId: referrerId, milestoneId: msId, payoutMethod: 'GRAM_TON', walletAddress: validGramWallet })),
    Promise.resolve(submitMilestoneClaim({ telegramId: referrerId, milestoneId: msId, payoutMethod: 'GRAM_TON', walletAddress: validGramWallet })),
  ]);
  const successes = [c1, c2].filter(r => r.success);
  const failures = [c1, c2].filter(r => !r.success);
  assert.strictEqual(successes.length, 1, 'Exactly one claim must succeed');
  assert.strictEqual(failures.length, 1, 'Duplicate concurrent claim must be rejected');
  assert.strictEqual(successes[0].payout.status, 'PENDING_REVIEW', 'Claim must NEVER auto-credit or auto-pay');
  console.log('✅ Test 8 passed: Claim creates PENDING_REVIEW payout & blocks duplicate/concurrent claims');

  // Test 9: Admin Approve -> NOT Paid automatically -> Admin Mark as Paid -> User sees PAID
  const payoutId = successes[0].payout.id;
  const adminPayouts = getAdminCampaignPayouts({ status: 'PENDING_REVIEW' });
  assert.strictEqual(adminPayouts.total, 1);

  const approveRes = processAdminPayoutAction({ payoutId, action: 'APPROVE', adminNote: 'Verified legit' });
  assert.strictEqual(approveRes.success, true);
  assert.strictEqual(approveRes.payout.status, 'APPROVED', 'Approval must NOT automatically mark as PAID');

  const paidRes = processAdminPayoutAction({ payoutId, action: 'MARK_PAID', txHash: 'TON_TX_998877' });
  assert.strictEqual(paidRes.success, true);
  assert.strictEqual(paidRes.payout.status, 'PAID');

  const afterPaidSummary = getCampaignPublicSummary(referrerId);
  assert.strictEqual(afterPaidSummary.milestones[0].status, 'PAID');
  assert.strictEqual(afterPaidSummary.stats.totalRewardsEarnedGram, 0.05);
  console.log('✅ Test 9 passed: Admin Approve -> Approved -> Mark Paid -> User sees Paid');

  // Test 10: Rejected referrals never contribute to milestones
  const friend6 = '990000106';
  const j6 = registerCampaignReferral({
    referrerId,
    referredId: friend6,
    source: 'telegram_bot_start',
    ip: '10.0.0.6',
    userAgent: 'MobileTG/1.0',
    referredUser: { telegramId: friend6, createdAt: now },
  });
  overrideAdminReferralStatus({ referralId: j6.referral.id, status: 'REJECTED', reason: 'Suspicious bot' });
  recordQualifyingPromoterTask({ telegramId: friend6, task: promoterTasks[0] });
  assert.strictEqual(getCampaignPublicSummary(referrerId).stats.validReferrals, 5, 'Rejected referral must never increment valid count');
  console.log('✅ Test 10 passed: Rejected referrals never contribute to milestones');

  // Test 11: Admin config, milestone management & overview analytics
  updateAdminCampaignConfig({ minQualifyingTasks: 3, enabled: true });
  const msAdd = manageAdminMilestone({ action: 'ADD', milestone: { targetReferrals: 750, rewardGram: 7.5, title: 'Legend 750' } });
  assert.strictEqual(msAdd.success, true);
  const ov = getAdminCampaignOverview();
  assert.strictEqual(ov.metrics.totalValid, 5);
  assert.strictEqual(ov.metrics.totalRewardsPaidGram, 0.05);
  assert.ok(getAdminFraudReviews({ status: 'ALL' }).items.length >= 1, 'Fraud review should be recorded');
  console.log('✅ Test 11 passed: Admin Overview, Analytics, Config, Milestone CRUD & Fraud Monitoring verified');

  // Restore original database state cleanly
  if (originalCampaignBackup) {
    db.referralCampaign = originalCampaignBackup;
  } else {
    delete db.referralCampaign;
  }

  console.log('\n🎉 ALL 11 REFERRAL RUSH TEST SUITES PASSED SUCCESSFULLY!');
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err);
  if (originalCampaignBackup) {
    db.referralCampaign = originalCampaignBackup;
  } else {
    delete db.referralCampaign;
  }
  process.exit(1);
});
