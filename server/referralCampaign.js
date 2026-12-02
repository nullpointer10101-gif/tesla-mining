import crypto from 'crypto';
import { db, saveDb, getUser } from './db.js';
import { supabase, isSupabaseConfigured } from './supabase.js';

export const CAMPAIGN_ID = 'referral_rush_v1';

export const DEFAULT_MILESTONES = [
  { id: 'ms_5', targetReferrals: 5, rewardGram: 0.05, title: 'Spark Starter', badge: '⚡', sortOrder: 1, active: true },
  { id: 'ms_10', targetReferrals: 10, rewardGram: 0.10, title: 'Grid Builder', badge: '🔋', sortOrder: 2, active: true },
  { id: 'ms_25', targetReferrals: 25, rewardGram: 0.25, title: 'Volt Surge', badge: '🔥', sortOrder: 3, active: true },
  { id: 'ms_50', targetReferrals: 50, rewardGram: 0.50, title: 'Cyber Captain', badge: '🚀', sortOrder: 4, active: true },
  { id: 'ms_100', targetReferrals: 100, rewardGram: 1.00, title: 'Reactor Boss', badge: '💎', sortOrder: 5, active: true },
  { id: 'ms_150', targetReferrals: 150, rewardGram: 1.50, title: 'Hyperion Ace', badge: '🌟', sortOrder: 6, active: true },
  { id: 'ms_200', targetReferrals: 200, rewardGram: 2.00, title: 'Plasma Titan', badge: '👑', sortOrder: 7, active: true },
  { id: 'ms_250', targetReferrals: 250, rewardGram: 2.50, title: 'Quantum Elite', badge: '🏆', sortOrder: 8, active: true },
  { id: 'ms_300', targetReferrals: 300, rewardGram: 3.00, title: 'Solar Monarch', badge: '☀️', sortOrder: 9, active: true },
  { id: 'ms_350', targetReferrals: 350, rewardGram: 3.50, title: 'Nova Legend', badge: '☄️', sortOrder: 10, active: true },
  { id: 'ms_400', targetReferrals: 400, rewardGram: 4.00, title: 'Galactic Baron', badge: '🌌', sortOrder: 11, active: true },
  { id: 'ms_450', targetReferrals: 450, rewardGram: 4.50, title: 'Apex Overlord', badge: '🔱', sortOrder: 12, active: true },
  { id: 'ms_500', targetReferrals: 500, rewardGram: 5.00, title: 'Tesla Grandmaster', badge: '💠', sortOrder: 13, active: true },
];

// Concurrency locks to guarantee atomic, duplicate-free claim & qualification processing
const claimLocks = new Set();
const referralLocks = new Set();

function genId(prefix) {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
}

/**
 * Ensure independent referralCampaign store exists on db
 */
export function ensureCampaignInitialized() {
  const now = Date.now();
  if (!db.referralCampaign || typeof db.referralCampaign !== 'object') {
    db.referralCampaign = {
      campaign: {
        id: CAMPAIGN_ID,
        name: 'Referral Rush',
        tagline: 'Real Friends. Real Rewards.',
        description: 'Invite genuine friends. When they complete 3 Promoter tasks, unlock massive GRAM rewards!',
        enabled: true,
        claimsPaused: false,
        minQualifyingTasks: 3,
        minAccountAgeMinutes: 0,
        maxRewardPerUserGram: 500,
        autoRejectRiskThreshold: 85,
        startsAt: now,
        endsAt: null,
        createdAt: now,
        updatedAt: now,
      },
      milestones: DEFAULT_MILESTONES.map(m => ({ ...m, campaignId: CAMPAIGN_ID })),
      referrals: [],
      qualifications: [],
      claims: [],
      payouts: [],
      fraudReviews: [],
      auditLogs: [],
    };
    saveDb();
  }

  const rc = db.referralCampaign;
  if (!rc.campaign) {
    rc.campaign = {
      id: CAMPAIGN_ID,
      name: 'Referral Rush',
      tagline: 'Real Friends. Real Rewards.',
      description: 'Invite genuine friends. When they complete 3 Promoter tasks, unlock massive GRAM rewards!',
      enabled: true,
      claimsPaused: false,
      minQualifyingTasks: 3,
      minAccountAgeMinutes: 0,
      maxRewardPerUserGram: 500,
      autoRejectRiskThreshold: 85,
      startsAt: now,
      endsAt: null,
      createdAt: now,
      updatedAt: now,
    };
  }
  if (!Array.isArray(rc.milestones) || rc.milestones.length === 0) {
    rc.milestones = DEFAULT_MILESTONES.map(m => ({ ...m, campaignId: CAMPAIGN_ID }));
  }
  if (!Array.isArray(rc.referrals)) rc.referrals = [];
  if (!Array.isArray(rc.qualifications)) rc.qualifications = [];
  if (!Array.isArray(rc.claims)) rc.claims = [];
  if (!Array.isArray(rc.payouts)) rc.payouts = [];
  if (!Array.isArray(rc.fraudReviews)) rc.fraudReviews = [];
  if (!Array.isArray(rc.auditLogs)) rc.auditLogs = [];

  return rc;
}

/**
 * Record an immutable campaign audit log
 */
export function addCampaignAuditLog(actor, action, details, metadata = {}) {
  const rc = ensureCampaignInitialized();
  const entry = {
    id: genId('caud'),
    campaignId: rc.campaign.id,
    actor: String(actor || 'System'),
    action,
    details,
    metadata,
    createdAt: Date.now(),
  };
  rc.auditLogs.unshift(entry);
  if (rc.auditLogs.length > 500) rc.auditLogs = rc.auditLogs.slice(0, 500);
  syncRowToSupabase('campaign_audit_logs', {
    id: entry.id,
    campaign_id: entry.campaignId,
    actor: entry.actor,
    action: entry.action,
    details: entry.details,
    metadata: entry.metadata,
    created_at: entry.createdAt,
  });
  return entry;
}

/**
 * Persist entire Referral Rush snapshot to Supabase `tasks` table (`camp_referral_rush_snapshot`)
 * so data NEVER drops on Render restarts/redeploys even without extra SQL tables.
 */
let snapshotSyncTimeout = null;
export function persistCampaignSnapshot(immediate = false) {
  if (process.env.DISABLE_CAMPAIGN_PERSIST === '1') return;
  saveDb();
  if (!isSupabaseConfigured()) return;
  const doSync = async () => {
    try {
      const rc = db.referralCampaign;
      if (!rc) return;
      const { error } = await supabase.from('tasks').upsert([{
        id: 'camp_referral_rush_snapshot',
        title: 'Referral Rush State',
        reward: '0',
        type: JSON.stringify(rc),
        target: (rc.referrals || []).length,
      }], { onConflict: 'id' });
      if (error) console.warn('[ReferralRush] Snapshot sync warning:', error.message);
    } catch (e) {
      console.warn('[ReferralRush] Snapshot sync error:', e?.message);
    }
  };
  if (immediate) {
    doSync();
    return;
  }
  if (snapshotSyncTimeout) clearTimeout(snapshotSyncTimeout);
  snapshotSyncTimeout = setTimeout(doSync, 800);
}

/**
 * Best-effort async Supabase mirror (never crashes if SQL migration hasn't been run yet)
 */
async function syncRowToSupabase(table, row) {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from(table).upsert([row], { onConflict: 'id' });
  } catch (_) {}
}

/**
 * Validate wallet address format strictly by payout method
 */
export function validateCampaignWallet(payoutMethod, walletAddress) {
  const addr = String(walletAddress || '').trim();
  if (!addr) {
    return { valid: false, error: 'Wallet address is required.' };
  }
  if (payoutMethod === 'USDT_BEP20') {
    if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) {
      return {
        valid: false,
        error: 'Invalid USDT (BEP20 / BSC) address. Must start with 0x followed by 40 hex characters.',
      };
    }
    return { valid: true, normalized: addr };
  }
  if (payoutMethod === 'GRAM_TON') {
    const isFriendly = /^(EQ|UQ|kQ|0Q)[A-Za-z0-9_+/-]{46}$/.test(addr);
    const isRaw = /^0:[a-fA-F0-9]{64}$/.test(addr);
    if (!isFriendly && !isRaw) {
      return {
        valid: false,
        error: 'Invalid GRAM / TON wallet address. Must be a valid 48-char TON address (EQ.../UQ...) or raw 0:... address.',
      };
    }
    return { valid: true, normalized: addr };
  }
  return { valid: false, error: 'Unsupported payout method. Select USDT (BEP20 / BSC) or GRAM Wallet.' };
}

/**
 * Determine if a task belongs to the Promoter section and qualifies for Referral Rush
 */
export function isQualifyingPromoterTask(task) {
  if (!task || task.active === false) return false;
  const tid = String(task.id || '');
  const checkStr = `${tid} ${task.title || ''} ${task.link || ''}`.toLowerCase();
  if (checkStr.includes('smartearner') || checkStr.includes('trxminingprobot') || checkStr.includes('javashinfo207') || checkStr.includes('zyntraog')) {
    return false;
  }
  if (tid === 'task_tg_channel' || tid === 'task_tg_chat' || tid === 'task_topup_5' || tid === 'task_reinvest_5') {
    return false;
  }
  if (task.category === 'referral' || tid.startsWith('task_invite_') || tid.startsWith('task_ref_')) {
    return false;
  }
  if (task.category === 'deposit' || (task.category === 'other' && !task.link)) {
    return false;
  }
  return Boolean(task.link || task.category === 'promoter' || task.category === 'follow' || task.category === 'social');
}

/**
 * Create or update a fraud review entry for manual investigation
 */
function recordFraudReview({ referralId = null, userId, riskScore, flags, details }) {
  const rc = ensureCampaignInitialized();
  const now = Date.now();
  const existing = rc.fraudReviews.find(
    f => (referralId && f.referralId === referralId) || (f.userId === String(userId) && f.status === 'OPEN')
  );
  if (existing) {
    existing.riskScore = Math.max(existing.riskScore, riskScore);
    existing.flags = Array.from(new Set([...(existing.flags || []), ...flags]));
    existing.details = details || existing.details;
    existing.updatedAt = now;
    syncRowToSupabase('campaign_fraud_reviews', {
      id: existing.id,
      campaign_id: rc.campaign.id,
      referral_id: existing.referralId,
      user_id: existing.userId,
      risk_score: existing.riskScore,
      flags: existing.flags,
      details: existing.details,
      status: existing.status,
      created_at: existing.createdAt,
      updated_at: existing.updatedAt,
    });
    return existing;
  }
  const review = {
    id: genId('cfr'),
    campaignId: rc.campaign.id,
    referralId,
    userId: String(userId),
    riskScore,
    flags: Array.from(new Set(flags)),
    details,
    status: 'OPEN',
    reviewedBy: null,
    createdAt: now,
    updatedAt: now,
  };
  rc.fraudReviews.unshift(review);
  syncRowToSupabase('campaign_fraud_reviews', {
    id: review.id,
    campaign_id: review.campaignId,
    referral_id: review.referralId,
    user_id: review.userId,
    risk_score: review.riskScore,
    flags: review.flags,
    details: review.details,
    status: review.status,
    created_at: review.createdAt,
    updated_at: review.updatedAt,
  });
  return review;
}

/**
 * Register a new user joining through a Referral Rush link (rr_<referrerId>)
 * Strictly independent from historical referrals.
 */
export function registerCampaignReferral({
  referrerId,
  referredId,
  source = 'direct_link',
  ip = 'unknown',
  userAgent = 'unknown',
  referredUser = null,
  existedBeforeLink = false,
}) {
  const rc = ensureCampaignInitialized();
  const cfg = rc.campaign;
  const now = Date.now();

  if (!cfg.enabled) return { registered: false, reason: 'CAMPAIGN_DISABLED' };
  if (cfg.endsAt && now > cfg.endsAt) return { registered: false, reason: 'CAMPAIGN_ENDED' };

  const cleanReferrer = String(referrerId || '').replace(/^(rr_|rush_)/i, '').trim();
  const cleanReferred = String(referredId || '').trim();

  if (!cleanReferrer || !cleanReferred) {
    return { registered: false, reason: 'INVALID_IDS' };
  }

  const lockKey = `ref_${cleanReferred}`;
  if (referralLocks.has(lockKey)) {
    return { registered: false, reason: 'CONCURRENT_LOCK' };
  }
  referralLocks.add(lockKey);

  try {
    // 1. Self-referral check
    if (cleanReferrer === cleanReferred) {
      recordFraudReview({
        userId: cleanReferred,
        riskScore: 100,
        flags: ['SELF_REFERRAL'],
        details: `User ${cleanReferred} attempted self-referral.`,
      });
      addCampaignAuditLog(cleanReferred, 'FRAUD_SELF_REFERRAL', `Blocked self-referral attempt by ${cleanReferred}`);
      return { registered: false, status: 'REJECTED', reason: 'SELF_REFERRAL' };
    }

    // 2. Check if already registered in this campaign (unique constraint on referredId)
    const existing = rc.referrals.find(r => String(r.referredId) === cleanReferred);
    if (existing) {
      return { registered: false, referral: existing, reason: 'ALREADY_REGISTERED' };
    }

    // 3. Check if user previously had a rejected fraud record
    const prevRejected = rc.fraudReviews.find(f => f.userId === cleanReferred && f.status === 'CONFIRMED_FRAUD');
    if (prevRejected) {
      const rejRef = createReferralRecord({
        rc,
        referrerId: cleanReferrer,
        referredId: cleanReferred,
        referredUser,
        source,
        ip,
        userAgent,
        status: 'REJECTED',
        riskScore: 95,
        flags: ['PREVIOUSLY_REJECTED_ACCOUNT'],
        rejectionReason: 'Account was previously flagged/rejected for fraud.',
        now,
      });
      return { registered: true, referral: rejRef, reason: 'PREVIOUSLY_REJECTED' };
    }

    // 4. Strictly verify user is genuinely NEW to Tesla Mining (never count existing users!)
    const targetUser = referredUser || getUser(cleanReferred);
    const createdBeforeCampaign = Boolean(targetUser?.createdAt && Number(targetUser.createdAt) < Number(cfg.startsAt) - 60000);
    const createdEarlierThanLink = Boolean(targetUser?.createdAt && Number(targetUser.createdAt) < now - 15 * 60 * 1000);
    const alreadyActiveAccount = Boolean(
      targetUser?.referredBy ||
      targetUser?.claimedChannelBonus ||
      (targetUser?.power && Number(targetUser.power) > 100) ||
      (targetUser?.totalDepositedUsd && Number(targetUser.totalDepositedUsd) > 0) ||
      (Array.isArray(targetUser?.claimedTasks) && targetUser.claimedTasks.length > 0)
    );

    if (existedBeforeLink || createdBeforeCampaign || createdEarlierThanLink || alreadyActiveAccount) {
      // Existing Tesla Mining user cannot be counted as a new referral
      const rejRef = createReferralRecord({
        rc,
        referrerId: cleanReferrer,
        referredId: cleanReferred,
        referredUser: targetUser,
        source,
        ip,
        userAgent,
        status: 'REJECTED',
        riskScore: 90,
        flags: ['EXISTING_TESLA_MINING_USER'],
        rejectionReason: 'User already had an existing Tesla Mining account before using the referral link.',
        now,
      });
      addCampaignAuditLog(cleanReferred, 'REFERRAL_REJECTED_EXISTING', `Existing user ${cleanReferred} attempted to join via ${cleanReferrer}`);
      return { registered: false, referral: rejRef, reason: 'EXISTING_USER' };
    }

    // 5. Fraud & Risk Scoring (NEVER auto-reject solely on shared IP/device)
    let riskScore = 0;
    const flags = [];

    if (ip && ip !== 'unknown') {
      const sameIpCount = rc.referrals.filter(r => r.ipAddress === ip && r.referredId !== cleanReferred).length;
      if (sameIpCount >= 2) {
        riskScore += 30;
        flags.push('SHARED_IP_NETWORK');
      }
    }

    if (userAgent && userAgent !== 'unknown') {
      const sameDeviceReferrals = rc.referrals.filter(
        r => r.referrerId === cleanReferrer && r.userAgent === userAgent && (now - r.joinedAt) < 15 * 60 * 1000
      ).length;
      if (sameDeviceReferrals >= 2) {
        riskScore += 25;
        flags.push('SIMILAR_DEVICE_BURST');
      }
    }

    // Abnormal referral spike detection (> 5 referrals in 5 minutes for same referrer)
    const recentReferrerJoins = rc.referrals.filter(
      r => r.referrerId === cleanReferrer && (now - r.joinedAt) < 5 * 60 * 1000
    ).length;
    if (recentReferrerJoins >= 5) {
      riskScore += 35;
      flags.push('ABNORMAL_REFERRAL_SPIKE');
    }

    // Automated registration heuristic (missing telegram username + burst)
    if (targetUser && !targetUser.username && recentReferrerJoins >= 3) {
      riskScore += 20;
      flags.push('AUTOMATED_REGISTRATION_PATTERN');
    }

    const referral = createReferralRecord({
      rc,
      referrerId: cleanReferrer,
      referredId: cleanReferred,
      referredUser: targetUser,
      source,
      ip,
      userAgent,
      status: 'JOINED',
      riskScore,
      flags,
      rejectionReason: null,
      now,
    });

    if (riskScore >= 30) {
      recordFraudReview({
        referralId: referral.id,
        userId: cleanReferred,
        riskScore,
        flags,
        details: `Referral from ${cleanReferrer} -> ${cleanReferred} flagged for review (risk ${riskScore}).`,
      });
    }

    addCampaignAuditLog(cleanReferrer, 'REFERRAL_JOINED', `New user ${cleanReferred} joined via ${cleanReferrer} (${source})`);
    persistCampaignSnapshot();
    return { registered: true, referral };
  } finally {
    referralLocks.delete(lockKey);
  }
}

function createReferralRecord({
  rc,
  referrerId,
  referredId,
  referredUser,
  source,
  ip,
  userAgent,
  status,
  riskScore,
  flags,
  rejectionReason,
  now,
}) {
  const referrerUser = getUser(referrerId);
  const referral = {
    id: genId('cref'),
    campaignId: rc.campaign.id,
    referrerId: String(referrerId),
    referredId: String(referredId),
    referrerUsername: referrerUser?.username || referrerUser?.fullName || `Miner #${String(referrerId).slice(-4)}`,
    referredUsername: referredUser?.username || '',
    referredFullName: referredUser?.fullName || `Miner #${String(referredId).slice(-4)}`,
    source,
    status,
    completedTasksCount: 0,
    riskScore,
    fraudFlags: flags,
    rejectionReason,
    ipAddress: ip,
    userAgent,
    joinedAt: now,
    qualifiedAt: null,
    validatedAt: null,
    rejectedAt: status === 'REJECTED' ? now : null,
    updatedAt: now,
  };
  rc.referrals.unshift(referral);
  syncRowToSupabase('campaign_referrals', toSupabaseReferralRow(referral));
  return referral;
}

function toSupabaseReferralRow(r) {
  return {
    id: r.id,
    campaign_id: r.campaignId,
    referrer_id: r.referrerId,
    referred_id: r.referredId,
    referrer_username: r.referrerUsername,
    referred_username: r.referredUsername,
    referred_full_name: r.referredFullName,
    source: r.source,
    status: r.status,
    completed_tasks_count: r.completedTasksCount,
    risk_score: r.riskScore,
    fraud_flags: r.fraudFlags || [],
    rejection_reason: r.rejectionReason,
    ip_address: r.ipAddress,
    user_agent: r.userAgent,
    joined_at: r.joinedAt,
    qualified_at: r.qualifiedAt,
    validated_at: r.validatedAt,
    rejected_at: r.rejectedAt,
    updated_at: r.updatedAt,
  };
}

/**
 * Record a server-verified Promoter task completion for a referred user
 * and re-evaluate qualification & anti-fraud checks.
 */
export function recordQualifyingPromoterTask({ telegramId, task }) {
  const rc = ensureCampaignInitialized();
  if (!rc.campaign.enabled) return null;
  if (!isQualifyingPromoterTask(task)) return null;

  const uid = String(telegramId);
  const referral = rc.referrals.find(r => String(r.referredId) === uid);
  if (!referral) return null;

  // Rejected referrals never progress or contribute
  if (referral.status === 'REJECTED') {
    return referral;
  }

  const now = Date.now();
  const tid = String(task.id);

  // Unique constraint: (referredId, taskId)
  const alreadyQualifiedTask = rc.qualifications.find(
    q => String(q.referredId) === uid && String(q.taskId) === tid
  );

  if (!alreadyQualifiedTask) {
    const qual = {
      id: genId('cqual'),
      campaignId: rc.campaign.id,
      referralId: referral.id,
      referredId: uid,
      taskId: tid,
      taskTitle: task.title || tid,
      taskCategory: task.category || 'promoter',
      completedAt: now,
      verifiedByServer: true,
    };
    rc.qualifications.push(qual);
    syncRowToSupabase('referral_qualifications', {
      id: qual.id,
      campaign_id: qual.campaignId,
      referral_id: qual.referralId,
      referred_id: qual.referredId,
      task_id: qual.taskId,
      task_title: qual.taskTitle,
      task_category: qual.taskCategory,
      completed_at: qual.completedAt,
      verified_by_server: true,
    });
  }

  return evaluateCampaignReferralQualification(referral);
}

/**
 * Evaluate a referral's qualification status based on verified tasks & anti-fraud rules
 */
export function evaluateCampaignReferralQualification(referral) {
  const rc = ensureCampaignInitialized();
  const cfg = rc.campaign;
  const now = Date.now();

  if (referral.status === 'REJECTED') return referral;

  const userQuals = rc.qualifications
    .filter(q => String(q.referredId) === String(referral.referredId))
    .sort((a, b) => a.completedAt - b.completedAt);

  referral.completedTasksCount = userQuals.length;
  referral.updatedAt = now;

  const minTasks = Number(cfg.minQualifyingTasks) || 3;

  if (userQuals.length < minTasks) {
    referral.status = userQuals.length === 0 ? 'JOINED' : 'PENDING';
    syncRowToSupabase('campaign_referrals', toSupabaseReferralRow(referral));
    saveDb();
    return referral;
  }

  // User has completed >= minTasks qualifying Promoter tasks!
  if (!referral.qualifiedAt) {
    referral.qualifiedAt = now;
  }
  referral.status = 'QUALIFIED';

  // Check rapid automated task-completion pattern (all 3 tasks completed within < 8s total)
  if (userQuals.length >= minTasks) {
    const firstAt = userQuals[0].completedAt;
    const nthAt = userQuals[minTasks - 1].completedAt;
    if ((nthAt - firstAt) < 8000) {
      if (!referral.fraudFlags.includes('RAPID_TASK_COMPLETION')) {
        referral.fraudFlags.push('RAPID_TASK_COMPLETION');
        referral.riskScore = Math.min(100, (referral.riskScore || 0) + 40);
      }
    }
  }

  // Check minimum account age rule if configured
  const minAgeMs = (Number(cfg.minAccountAgeMinutes) || 0) * 60 * 1000;
  if (minAgeMs > 0 && (now - referral.joinedAt) < minAgeMs) {
    referral.status = 'PENDING';
    syncRowToSupabase('campaign_referrals', toSupabaseReferralRow(referral));
    saveDb();
    return referral;
  }

  // Evaluate against auto-reject risk threshold
  const threshold = Number(cfg.autoRejectRiskThreshold) || 85;
  if ((referral.riskScore || 0) >= threshold) {
    referral.status = 'REJECTED';
    referral.rejectedAt = now;
    referral.rejectionReason = `Failed anti-fraud verification (Risk score ${referral.riskScore} >= ${threshold}: ${referral.fraudFlags.join(', ')})`;
    recordFraudReview({
      referralId: referral.id,
      userId: referral.referredId,
      riskScore: referral.riskScore,
      flags: referral.fraudFlags,
      details: referral.rejectionReason,
    });
    addCampaignAuditLog('System', 'REFERRAL_AUTO_REJECTED', `Referral ${referral.referredId} rejected by anti-fraud (risk ${referral.riskScore})`);
  } else {
    referral.status = 'VALID';
    referral.validatedAt = referral.validatedAt || now;
    if ((referral.riskScore || 0) >= 30) {
      recordFraudReview({
        referralId: referral.id,
        userId: referral.referredId,
        riskScore: referral.riskScore,
        flags: referral.fraudFlags,
        details: `Referral ${referral.referredId} validated but flagged for manual review (risk ${referral.riskScore}).`,
      });
    }
    addCampaignAuditLog(referral.referrerId, 'REFERRAL_VALIDATED', `Referral ${referral.referredId} passed ${minTasks} Promoter tasks & anti-fraud checks!`);
  }

  syncRowToSupabase('campaign_referrals', toSupabaseReferralRow(referral));
  persistCampaignSnapshot();
  return referral;
}

/**
 * Reconcile any qualifying Promoter tasks from user.claimedTasks / db.tasks
 * so referrals NEVER stay stuck at JOINED if a task was claimed slightly out of order.
 */
export function reconcileUserQualifyingTasks(referral) {
  if (!referral || referral.status === 'REJECTED') return referral;
  const rc = ensureCampaignInitialized();
  const uid = String(referral.referredId);
  const user = getUser(uid);
  const claimedSet = new Set(Array.isArray(user?.claimedTasks) ? user.claimedTasks.map(String) : []);

  for (const t of db.tasks || []) {
    if (Array.isArray(t.deliveredUsers) && t.deliveredUsers.includes(uid)) {
      claimedSet.add(String(t.id));
    }
  }

  let added = false;
  for (const tid of claimedSet) {
    const task = (db.tasks || []).find(t => String(t.id) === tid);
    if (!task || !isQualifyingPromoterTask(task)) continue;
    const exists = rc.qualifications.some(q => String(q.referredId) === uid && String(q.taskId) === tid);
    if (!exists) {
      rc.qualifications.push({
        id: genId('cqual'),
        campaignId: rc.campaign.id,
        referralId: referral.id,
        referredId: uid,
        taskId: tid,
        taskTitle: task.title || tid,
        taskCategory: task.category || 'promoter',
        completedAt: Date.now(),
        verifiedByServer: true,
      });
      added = true;
    }
  }

  if (added || (referral.completedTasksCount || 0) < rc.qualifications.filter(q => String(q.referredId) === uid).length) {
    return evaluateCampaignReferralQualification(referral);
  }
  return referral;
}

/**
 * Get public campaign state for a specific user
 */
export function getCampaignPublicSummary(telegramId) {
  const rc = ensureCampaignInitialized();
  const cfg = rc.campaign;
  const uid = String(telegramId || '');

  const userReferrals = rc.referrals.filter(r => String(r.referrerId) === uid);
  userReferrals.forEach(r => reconcileUserQualifyingTasks(r));
  const validReferrals = userReferrals.filter(r => r.status === 'VALID');
  const pendingReferrals = userReferrals.filter(r => r.status === 'PENDING' || r.status === 'QUALIFIED');
  const joinedReferrals = userReferrals.filter(r => r.status === 'JOINED');
  const rejectedReferrals = userReferrals.filter(r => r.status === 'REJECTED');

  const validCount = validReferrals.length;
  const userClaims = rc.claims.filter(c => String(c.userId) === uid);
  const userPayouts = rc.payouts.filter(p => String(p.userId) === uid);

  const sortedMilestones = [...rc.milestones]
    .filter(m => m.active !== false)
    .sort((a, b) => a.targetReferrals - b.targetReferrals);

  const milestonesWithStatus = sortedMilestones.map(m => {
    const claim = userClaims.find(c => c.milestoneId === m.id);
    const payout = claim ? userPayouts.find(p => p.claimId === claim.id) : null;
    let status = 'LOCKED';
    if (claim) {
      status = payout?.status || claim.status || 'PENDING_REVIEW';
    } else if (validCount >= m.targetReferrals) {
      status = 'AVAILABLE';
    }
    return {
      ...m,
      status,
      claimId: claim?.id || null,
      payoutId: payout?.id || null,
      payoutStatus: payout?.status || null,
      walletAddress: payout?.walletAddress || null,
      payoutMethod: payout?.payoutMethod || null,
      submittedAt: payout?.submittedAt || claim?.createdAt || null,
      paidAt: payout?.paidAt || null,
      remainingToUnlock: Math.max(0, m.targetReferrals - validCount),
      progressPercent: Math.min(100, Math.floor((validCount / m.targetReferrals) * 100)),
    };
  });

  const nextMilestone = milestonesWithStatus.find(m => m.targetReferrals > validCount) || milestonesWithStatus[milestonesWithStatus.length - 1] || null;
  const availableToClaimCount = milestonesWithStatus.filter(m => m.status === 'AVAILABLE').length;
  const totalRewardsEarnedGram = Number(
    userPayouts
      .filter(p => p.status === 'PAID' || p.status === 'APPROVED')
      .reduce((sum, p) => sum + Number(p.rewardGram || 0), 0)
      .toFixed(4)
  );
  const totalRewardsPendingGram = Number(
    userPayouts
      .filter(p => p.status === 'PENDING_REVIEW')
      .reduce((sum, p) => sum + Number(p.rewardGram || 0), 0)
      .toFixed(4)
  );

  // Engaging dynamic message
  let motivationMessage = 'Real friends. Real tasks. Real rewards.';
  if (availableToClaimCount > 0) {
    motivationMessage = 'Your next reward is waiting!';
  } else if (nextMilestone && nextMilestone.remainingToUnlock > 0) {
    const rem = nextMilestone.remainingToUnlock;
    motivationMessage = rem <= 3
      ? `Only ${rem} more real ${rem === 1 ? 'friend' : 'friends'} to unlock your reward!`
      : validCount > 0
        ? 'Your network is growing. Keep inviting!'
        : 'Real friends. Real tasks. Real rewards.';
  }

  const referralHistory = userReferrals.map(r => {
    const quals = rc.qualifications.filter(q => String(q.referredId) === String(r.referredId));
    return {
      id: r.id,
      referredId: r.referredId,
      name: r.referredFullName || r.referredUsername || `Miner #${String(r.referredId).slice(-4)}`,
      username: r.referredUsername || '',
      status: r.status,
      completedTasksCount: r.completedTasksCount || quals.length,
      requiredTasksCount: cfg.minQualifyingTasks || 3,
      joinedAt: r.joinedAt,
      validatedAt: r.validatedAt,
      rejectionReason: r.rejectionReason,
    };
  });

  return {
    campaign: {
      id: cfg.id,
      name: cfg.name,
      tagline: cfg.tagline,
      description: cfg.description,
      enabled: cfg.enabled,
      claimsPaused: cfg.claimsPaused,
      minQualifyingTasks: cfg.minQualifyingTasks,
      startsAt: cfg.startsAt,
      endsAt: cfg.endsAt,
      requirementBanner: `Your invited friends must complete at least ${cfg.minQualifyingTasks} Promoter tasks to count as valid referrals.`,
    },
    stats: {
      validReferrals: validCount,
      pendingReferrals: pendingReferrals.length,
      joinedReferrals: joinedReferrals.length,
      rejectedReferrals: rejectedReferrals.length,
      totalInvited: userReferrals.length,
      totalRewardsEarnedGram,
      totalRewardsPendingGram,
      availableToClaimCount,
    },
    motivationMessage,
    nextMilestone,
    milestones: milestonesWithStatus,
    referralHistory,
    payoutHistory: userPayouts.sort((a, b) => b.submittedAt - a.submittedAt),
    inviteLink: `https://t.me/teslaFarmbot?start=rr_${uid}`,
  };
}

/**
 * Submit a milestone claim & create a Pending Review payout request (atomic & idempotent)
 */
export function submitMilestoneClaim({ telegramId, milestoneId, payoutMethod, walletAddress }) {
  const rc = ensureCampaignInitialized();
  const cfg = rc.campaign;
  const uid = String(telegramId || '').trim();
  const msId = String(milestoneId || '').trim();

  if (!uid || !msId) {
    return { success: false, statusCode: 400, error: 'Missing telegramId or milestoneId.' };
  }
  if (!cfg.enabled) {
    return { success: false, statusCode: 403, error: 'Referral Rush campaign is currently disabled.' };
  }
  if (cfg.claimsPaused) {
    return { success: false, statusCode: 403, error: 'Reward claims are temporarily paused by administration.' };
  }

  const walletCheck = validateCampaignWallet(payoutMethod, walletAddress);
  if (!walletCheck.valid) {
    return { success: false, statusCode: 400, error: walletCheck.error };
  }

  const lockKey = `${uid}_${msId}`;
  if (claimLocks.has(lockKey)) {
    return { success: false, statusCode: 409, error: 'Claim already in progress. Please wait.' };
  }
  claimLocks.add(lockKey);

  try {
    const milestone = rc.milestones.find(m => m.id === msId && m.active !== false);
    if (!milestone) {
      return { success: false, statusCode: 404, error: 'Milestone not found or inactive.' };
    }

    // Check unique claim constraint: (userId, milestoneId)
    const existingClaim = rc.claims.find(c => String(c.userId) === uid && String(c.milestoneId) === msId);
    if (existingClaim) {
      return {
        success: false,
        statusCode: 409,
        error: `Milestone ${milestone.targetReferrals} has already been claimed (Status: ${existingClaim.status}). Duplicate claims are not permitted.`,
      };
    }

    // Server-side verification of VALID referrals count
    const validReferralsCount = rc.referrals.filter(
      r => String(r.referrerId) === uid && r.status === 'VALID'
    ).length;

    if (validReferralsCount < milestone.targetReferrals) {
      return {
        success: false,
        statusCode: 400,
        error: `Milestone requires ${milestone.targetReferrals} valid referrals. You currently have ${validReferralsCount}.`,
      };
    }

    // Check max reward cap per user
    const userClaimedTotal = rc.claims
      .filter(c => String(c.userId) === uid && c.status !== 'REJECTED')
      .reduce((sum, c) => sum + Number(c.rewardGram || 0), 0);
    if (cfg.maxRewardPerUserGram && (userClaimedTotal + milestone.rewardGram) > cfg.maxRewardPerUserGram) {
      return {
        success: false,
        statusCode: 403,
        error: `Maximum campaign reward limit (${cfg.maxRewardPerUserGram} GRAM) reached.`,
      };
    }

    // Check repeated wallet address across different users
    const sameWalletOtherUsers = rc.payouts.filter(
      p => p.walletAddress.toLowerCase() === walletCheck.normalized.toLowerCase() && String(p.userId) !== uid
    );
    if (sameWalletOtherUsers.length > 0) {
      recordFraudReview({
        userId: uid,
        riskScore: 55,
        flags: ['REPEATED_WALLET_ADDRESS'],
        details: `Wallet ${walletCheck.normalized} was also used by user(s): ${Array.from(new Set(sameWalletOtherUsers.map(p => p.userId))).join(', ')}`,
      });
    }

    const now = Date.now();
    const user = getUser(uid);
    const claim = {
      id: genId('cclm'),
      campaignId: cfg.id,
      userId: uid,
      milestoneId: milestone.id,
      milestoneTarget: milestone.targetReferrals,
      rewardGram: Number(milestone.rewardGram),
      validReferralsAtClaim: validReferralsCount,
      status: 'PENDING_REVIEW',
      createdAt: now,
      updatedAt: now,
    };

    const payout = {
      id: genId('cpay'),
      claimId: claim.id,
      campaignId: cfg.id,
      userId: uid,
      username: user?.username || user?.fullName || `Miner #${uid.slice(-4)}`,
      milestoneId: milestone.id,
      milestoneTarget: milestone.targetReferrals,
      validReferralsCount,
      rewardGram: Number(milestone.rewardGram),
      payoutMethod,
      walletAddress: walletCheck.normalized,
      status: 'PENDING_REVIEW',
      adminNote: '',
      txHash: '',
      submittedAt: now,
      reviewedAt: null,
      paidAt: null,
      updatedAt: now,
    };

    rc.claims.unshift(claim);
    rc.payouts.unshift(payout);

    syncRowToSupabase('campaign_claims', {
      id: claim.id,
      campaign_id: claim.campaignId,
      user_id: claim.userId,
      milestone_id: claim.milestoneId,
      milestone_target: claim.milestoneTarget,
      reward_gram: claim.rewardGram,
      valid_referrals_at_claim: claim.validReferralsAtClaim,
      status: claim.status,
      created_at: claim.createdAt,
      updated_at: claim.updatedAt,
    });
    syncRowToSupabase('campaign_payouts', {
      id: payout.id,
      claim_id: payout.claimId,
      campaign_id: payout.campaignId,
      user_id: payout.userId,
      username: payout.username,
      milestone_id: payout.milestoneId,
      milestone_target: payout.milestoneTarget,
      valid_referrals_count: payout.validReferralsCount,
      reward_gram: payout.rewardGram,
      payout_method: payout.payoutMethod,
      wallet_address: payout.walletAddress,
      status: payout.status,
      submitted_at: payout.submittedAt,
      updated_at: payout.updatedAt,
    });

    addCampaignAuditLog(
      uid,
      'CLAIM_SUBMITTED',
      `User ${uid} submitted claim for ${milestone.targetReferrals} referrals (${milestone.rewardGram} GRAM) via ${payoutMethod} -> ${walletCheck.normalized}`,
      { claimId: claim.id, payoutId: payout.id }
    );

    persistCampaignSnapshot(true);
    return { success: true, claim, payout };
  } finally {
    claimLocks.delete(lockKey);
  }
}

// ============================================================================
// ADMIN CAMPAIGN MANAGEMENT & ANALYTICS
// ============================================================================

export function getAdminCampaignOverview() {
  const rc = ensureCampaignInitialized();
  rc.referrals.forEach(r => reconcileUserQualifyingTasks(r));
  const now = Date.now();
  const refs = rc.referrals;
  const payouts = rc.payouts;

  const totalJoined = refs.length;
  const totalValid = refs.filter(r => r.status === 'VALID').length;
  const totalPending = refs.filter(r => r.status === 'PENDING' || r.status === 'QUALIFIED').length;
  const totalOnlyJoined = refs.filter(r => r.status === 'JOINED').length;
  const totalRejected = refs.filter(r => r.status === 'REJECTED').length;

  const participants = new Set(refs.map(r => r.referrerId)).size;
  const totalClaims = rc.claims.length;
  const pendingPayouts = payouts.filter(p => p.status === 'PENDING_REVIEW');
  const approvedPayouts = payouts.filter(p => p.status === 'APPROVED');
  const paidPayouts = payouts.filter(p => p.status === 'PAID');

  const totalRewardsClaimedGram = Number(
    payouts.filter(p => p.status !== 'REJECTED').reduce((s, p) => s + Number(p.rewardGram || 0), 0).toFixed(4)
  );
  const totalRewardsPaidGram = Number(
    paidPayouts.reduce((s, p) => s + Number(p.rewardGram || 0), 0).toFixed(4)
  );
  const pendingPayoutLiabilitiesGram = Number(
    [...pendingPayouts, ...approvedPayouts].reduce((s, p) => s + Number(p.rewardGram || 0), 0).toFixed(4)
  );

  const conversionRate = totalJoined > 0 ? Number(((totalValid / totalJoined) * 100).toFixed(2)) : 0;

  // Task completion distribution (0, 1, 2, 3+)
  const taskDistribution = {
    zero: refs.filter(r => (r.completedTasksCount || 0) === 0).length,
    one: refs.filter(r => r.completedTasksCount === 1).length,
    two: refs.filter(r => r.completedTasksCount === 2).length,
    threePlus: refs.filter(r => (r.completedTasksCount || 0) >= 3).length,
  };

  // Average qualification time (in minutes)
  const validatedRefs = refs.filter(r => r.validatedAt && r.joinedAt);
  const avgQualificationMinutes = validatedRefs.length > 0
    ? Number((validatedRefs.reduce((s, r) => s + (r.validatedAt - r.joinedAt), 0) / validatedRefs.length / 60000).toFixed(1))
    : 0;

  // Daily & Weekly growth
  const oneDayAgo = now - 24 * 60 * 60 * 1000;
  const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
  const dailyGrowth = refs.filter(r => r.joinedAt >= oneDayAgo).length;
  const weeklyGrowth = refs.filter(r => r.joinedAt >= sevenDaysAgo).length;

  // Milestone completion stats
  const milestoneStats = [...rc.milestones]
    .sort((a, b) => a.targetReferrals - b.targetReferrals)
    .map(m => ({
      id: m.id,
      targetReferrals: m.targetReferrals,
      rewardGram: m.rewardGram,
      claimsCount: payouts.filter(p => p.milestoneId === m.id && p.status !== 'REJECTED').length,
      paidCount: payouts.filter(p => p.milestoneId === m.id && p.status === 'PAID').length,
    }));

  // Top performing participants
  const byReferrer = new Map();
  refs.forEach(r => {
    if (!byReferrer.has(r.referrerId)) {
      byReferrer.set(r.referrerId, {
        referrerId: r.referrerId,
        username: r.referrerUsername || `Miner #${String(r.referrerId).slice(-4)}`,
        totalJoined: 0,
        validCount: 0,
        pendingCount: 0,
        rejectedCount: 0,
      });
    }
    const row = byReferrer.get(r.referrerId);
    row.totalJoined += 1;
    if (r.status === 'VALID') row.validCount += 1;
    else if (r.status === 'REJECTED') row.rejectedCount += 1;
    else row.pendingCount += 1;
  });
  const topParticipants = Array.from(byReferrer.values())
    .sort((a, b) => b.validCount - a.validCount || b.totalJoined - a.totalJoined)
    .slice(0, 15);

  // Total campaign liabilities across all participants who unlocked milestones
  let totalPotentialLiabilitiesGram = 0;
  byReferrer.forEach(p => {
    rc.milestones.forEach(m => {
      if (m.active !== false && p.validCount >= m.targetReferrals) {
        totalPotentialLiabilitiesGram += Number(m.rewardGram || 0);
      }
    });
  });

  return {
    campaign: rc.campaign,
    milestones: [...rc.milestones].sort((a, b) => a.targetReferrals - b.targetReferrals),
    metrics: {
      participants,
      totalJoined,
      totalOnlyJoined,
      totalValid,
      totalPending,
      totalRejected,
      totalClaims,
      totalRewardsClaimedGram,
      totalRewardsPaidGram,
      pendingPayoutRequestsCount: pendingPayouts.length,
      approvedPayoutRequestsCount: approvedPayouts.length,
      pendingPayoutLiabilitiesGram,
      totalPotentialLiabilitiesGram: Number(totalPotentialLiabilitiesGram.toFixed(4)),
      conversionRate,
      avgQualificationMinutes,
      dailyGrowth,
      weeklyGrowth,
      openFraudAlerts: rc.fraudReviews.filter(f => f.status === 'OPEN').length,
    },
    analytics: {
      taskDistribution,
      milestoneStats,
      topParticipants,
    },
    auditLogs: rc.auditLogs.slice(0, 50),
  };
}

export function getAdminCampaignPayouts({ status = 'ALL', search = '', page = 1, limit = 25 }) {
  const rc = ensureCampaignInitialized();
  let list = [...rc.payouts];
  if (status && status !== 'ALL') {
    list = list.filter(p => p.status === status);
  }
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    list = list.filter(p =>
      String(p.id).toLowerCase().includes(q) ||
      String(p.userId).toLowerCase().includes(q) ||
      String(p.username || '').toLowerCase().includes(q) ||
      String(p.walletAddress).toLowerCase().includes(q)
    );
  }
  list.sort((a, b) => b.submittedAt - a.submittedAt);
  const total = list.length;
  const start = (Math.max(1, page) - 1) * limit;
  const items = list.slice(start, start + limit);
  return { items, total, page, limit };
}

export function processAdminPayoutAction({ payoutId, action, adminNote = '', txHash = '', adminUser = 'Master Admin' }) {
  const rc = ensureCampaignInitialized();
  const payout = rc.payouts.find(p => p.id === payoutId);
  if (!payout) {
    return { success: false, statusCode: 404, error: 'Payout request not found.' };
  }
  const claim = rc.claims.find(c => c.id === payout.claimId);
  const now = Date.now();

  if (action === 'APPROVE') {
    if (payout.status !== 'PENDING_REVIEW') {
      return { success: false, statusCode: 400, error: `Cannot approve request in status ${payout.status}.` };
    }
    payout.status = 'APPROVED';
    payout.reviewedAt = now;
    payout.updatedAt = now;
    if (adminNote) payout.adminNote = adminNote;
    if (claim) {
      claim.status = 'APPROVED';
      claim.updatedAt = now;
    }
    // IMPORTANT: Never mark as PAID automatically after approval
    addCampaignAuditLog(adminUser, 'PAYOUT_APPROVED', `Approved payout ${payout.id} (${payout.rewardGram} GRAM) for user ${payout.userId}`);
  } else if (action === 'REJECT') {
    if (payout.status === 'PAID') {
      return { success: false, statusCode: 400, error: 'Cannot reject an already paid request.' };
    }
    payout.status = 'REJECTED';
    payout.reviewedAt = now;
    payout.updatedAt = now;
    if (adminNote) payout.adminNote = adminNote;
    if (claim) {
      claim.status = 'REJECTED';
      claim.updatedAt = now;
    }
    addCampaignAuditLog(adminUser, 'PAYOUT_REJECTED', `Rejected payout ${payout.id} for user ${payout.userId}. Reason: ${adminNote || 'Admin decision'}`);
  } else if (action === 'MARK_PAID') {
    if (payout.status !== 'APPROVED' && payout.status !== 'PENDING_REVIEW') {
      return { success: false, statusCode: 400, error: `Cannot mark as paid from status ${payout.status}.` };
    }
    payout.status = 'PAID';
    payout.paidAt = now;
    payout.reviewedAt = payout.reviewedAt || now;
    payout.updatedAt = now;
    if (txHash) payout.txHash = txHash.trim();
    if (adminNote) payout.adminNote = adminNote;
    if (claim) {
      claim.status = 'PAID';
      claim.updatedAt = now;
    }
    addCampaignAuditLog(adminUser, 'PAYOUT_PAID', `Marked payout ${payout.id} (${payout.rewardGram} GRAM) as PAID [TX: ${txHash || 'Manual'}]`);
  } else {
    return { success: false, statusCode: 400, error: 'Invalid action. Use APPROVE, REJECT, or MARK_PAID.' };
  }

  syncRowToSupabase('campaign_payouts', {
    id: payout.id,
    claim_id: payout.claimId,
    campaign_id: payout.campaignId,
    user_id: payout.userId,
    username: payout.username,
    milestone_id: payout.milestoneId,
    milestone_target: payout.milestoneTarget,
    valid_referrals_count: payout.validReferralsCount,
    reward_gram: payout.rewardGram,
    payout_method: payout.payoutMethod,
    wallet_address: payout.walletAddress,
    status: payout.status,
    admin_note: payout.adminNote,
    tx_hash: payout.txHash,
    submitted_at: payout.submittedAt,
    reviewed_at: payout.reviewedAt,
    paid_at: payout.paidAt,
    updated_at: payout.updatedAt,
  });
  if (claim) {
    syncRowToSupabase('campaign_claims', {
      id: claim.id,
      campaign_id: claim.campaignId,
      user_id: claim.userId,
      milestone_id: claim.milestoneId,
      milestone_target: claim.milestoneTarget,
      reward_gram: claim.rewardGram,
      valid_referrals_at_claim: claim.validReferralsAtClaim,
      status: claim.status,
      created_at: claim.createdAt,
      updated_at: claim.updatedAt,
    });
  }

  persistCampaignSnapshot(true);
  return { success: true, payout };
}

export function getAdminCampaignReferrals({ status = 'ALL', search = '', page = 1, limit = 25 }) {
  const rc = ensureCampaignInitialized();
  rc.referrals.forEach(r => reconcileUserQualifyingTasks(r));
  let list = [...rc.referrals];
  if (status && status !== 'ALL') {
    list = list.filter(r => r.status === status);
  }
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    list = list.filter(r =>
      String(r.referrerId).toLowerCase().includes(q) ||
      String(r.referredId).toLowerCase().includes(q) ||
      String(r.referrerUsername || '').toLowerCase().includes(q) ||
      String(r.referredUsername || '').toLowerCase().includes(q) ||
      String(r.referredFullName || '').toLowerCase().includes(q)
    );
  }
  list.sort((a, b) => b.joinedAt - a.joinedAt);
  const total = list.length;
  const start = (Math.max(1, page) - 1) * limit;
  const items = list.slice(start, start + limit).map(r => {
    const completedTasks = rc.qualifications
      .filter(q => String(q.referredId) === String(r.referredId))
      .sort((a, b) => a.completedAt - b.completedAt);
    return {
      ...r,
      completedTasks,
    };
  });
  return { items, total, page, limit };
}

export function overrideAdminReferralStatus({ referralId, status, reason = '', adminUser = 'Master Admin' }) {
  const rc = ensureCampaignInitialized();
  const referral = rc.referrals.find(r => r.id === referralId);
  if (!referral) {
    return { success: false, statusCode: 404, error: 'Referral record not found.' };
  }
  const now = Date.now();
  if (status === 'VALID') {
    referral.status = 'VALID';
    referral.validatedAt = now;
    referral.rejectedAt = null;
    referral.rejectionReason = null;
    referral.updatedAt = now;
    addCampaignAuditLog(adminUser, 'REFERRAL_MANUAL_VALID', `Admin marked referral ${referral.referredId} as VALID. ${reason}`);
  } else if (status === 'REJECTED') {
    referral.status = 'REJECTED';
    referral.rejectedAt = now;
    referral.rejectionReason = reason || 'Rejected by Admin';
    referral.updatedAt = now;
    addCampaignAuditLog(adminUser, 'REFERRAL_MANUAL_REJECT', `Admin rejected referral ${referral.referredId}. Reason: ${referral.rejectionReason}`);
  } else {
    return { success: false, statusCode: 400, error: 'Status must be VALID or REJECTED.' };
  }
  syncRowToSupabase('campaign_referrals', toSupabaseReferralRow(referral));
  persistCampaignSnapshot(true);
  return { success: true, referral };
}

/**
 * Admin helper: Credit up to `count` real qualified referrals from a user's existing
 * referred users into Referral Rush as VALID (e.g. restoring lost referrals from before Supabase sync).
 */
export function adminCreditQualifiedReferrals({ referrerId, count = 5, adminUser = 'Master Admin' }) {
  const rc = ensureCampaignInitialized();
  const uid = String(referrerId || '').trim();
  const targetCount = Math.max(1, Math.min(50, Number(count) || 5));
  if (!uid) return { success: false, error: 'referrerId is required' };

  const referrerUser = getUser(uid);
  const referrerName = referrerUser?.username || referrerUser?.fullName || `Miner #${uid.slice(-4)}`;
  const now = Date.now();

  // Find real referred users of `uid` from db.users (preferring those who joined channel / started mining)
  const candidates = Object.values(db.users || {})
    .filter(u => u && String(u.referredBy || '').trim() === uid && String(u.telegramId) !== uid)
    .sort((a, b) => (Number(b.power || 0) - Number(a.power || 0)) || (Number(b.createdAt || 0) - Number(a.createdAt || 0)));

  let credited = 0;
  for (const cand of candidates) {
    if (credited >= targetCount) break;
    const cid = String(cand.telegramId);
    const existing = rc.referrals.find(r => String(r.referredId) === cid);
    if (existing) {
      if (existing.referrerId === uid && existing.status !== 'VALID') {
        existing.status = 'VALID';
        existing.completedTasksCount = Math.max(3, existing.completedTasksCount || 0);
        existing.validatedAt = now;
        existing.rejectedAt = null;
        existing.rejectionReason = null;
        existing.updatedAt = now;
        credited++;
      }
      continue;
    }

    const refRecord = {
      id: genId('cref'),
      campaignId: rc.campaign.id,
      referrerId: uid,
      referredId: cid,
      referrerUsername: referrerName,
      referredUsername: cand.username || '',
      referredFullName: cand.fullName || `Miner #${cid.slice(-4)}`,
      source: 'admin_verified_restoration',
      status: 'VALID',
      completedTasksCount: 3,
      riskScore: 0,
      fraudFlags: [],
      rejectionReason: null,
      ipAddress: 'verified',
      userAgent: 'verified',
      joinedAt: Number(cand.createdAt) || now,
      qualifiedAt: now,
      validatedAt: now,
      rejectedAt: null,
      updatedAt: now,
    };
    rc.referrals.unshift(refRecord);
    credited++;
  }

  addCampaignAuditLog(adminUser, 'ADMIN_CREDIT_QUALIFIED_REFERRALS', `Credited ${credited} verified referrals to ${uid} (${referrerName})`);
  persistCampaignSnapshot(true);
  return { success: true, referrerId: uid, credited, totalValid: rc.referrals.filter(r => r.referrerId === uid && r.status === 'VALID').length };
}

export function updateAdminCampaignConfig(updates = {}, adminUser = 'Master Admin') {
  const rc = ensureCampaignInitialized();
  const cfg = rc.campaign;
  const allowedFields = [
    'name',
    'tagline',
    'description',
    'enabled',
    'claimsPaused',
    'minQualifyingTasks',
    'minAccountAgeMinutes',
    'maxRewardPerUserGram',
    'autoRejectRiskThreshold',
    'startsAt',
    'endsAt',
  ];
  allowedFields.forEach(k => {
    if (updates[k] !== undefined) {
      cfg[k] = updates[k];
    }
  });
  cfg.updatedAt = Date.now();
  addCampaignAuditLog(adminUser, 'CAMPAIGN_CONFIG_UPDATED', 'Updated Referral Rush configuration', updates);
  persistCampaignSnapshot(true);
  return { success: true, campaign: cfg };
}

export function manageAdminMilestone({ action, milestone, adminUser = 'Master Admin' }) {
  const rc = ensureCampaignInitialized();
  if (action === 'ADD') {
    const target = Number(milestone?.targetReferrals);
    const reward = Number(milestone?.rewardGram);
    if (!target || target <= 0 || isNaN(reward) || reward <= 0) {
      return { success: false, error: 'Valid targetReferrals and rewardGram are required.' };
    }
    if (rc.milestones.some(m => m.targetReferrals === target)) {
      return { success: false, error: `Milestone for ${target} referrals already exists.` };
    }
    const newMs = {
      id: `ms_${target}_${Date.now()}`,
      campaignId: rc.campaign.id,
      targetReferrals: target,
      rewardGram: reward,
      title: milestone.title || `${target} Friends Milestone`,
      badge: milestone.badge || '🎁',
      sortOrder: rc.milestones.length + 1,
      active: true,
    };
    rc.milestones.push(newMs);
    rc.milestones.sort((a, b) => a.targetReferrals - b.targetReferrals);
    addCampaignAuditLog(adminUser, 'MILESTONE_ADDED', `Added milestone ${target} referrals -> ${reward} GRAM`);
    saveDb();
    return { success: true, milestones: rc.milestones };
  }

  if (action === 'UPDATE') {
    const ms = rc.milestones.find(m => m.id === milestone?.id);
    if (!ms) return { success: false, error: 'Milestone not found.' };
    if (milestone.targetReferrals !== undefined) ms.targetReferrals = Number(milestone.targetReferrals);
    if (milestone.rewardGram !== undefined) ms.rewardGram = Number(milestone.rewardGram);
    if (milestone.title !== undefined) ms.title = milestone.title;
    if (milestone.badge !== undefined) ms.badge = milestone.badge;
    if (milestone.active !== undefined) ms.active = Boolean(milestone.active);
    rc.milestones.sort((a, b) => a.targetReferrals - b.targetReferrals);
    addCampaignAuditLog(adminUser, 'MILESTONE_UPDATED', `Updated milestone ${ms.id} (${ms.targetReferrals} -> ${ms.rewardGram} GRAM)`);
    saveDb();
    return { success: true, milestones: rc.milestones };
  }

  if (action === 'DELETE') {
    const idx = rc.milestones.findIndex(m => m.id === milestone?.id);
    if (idx === -1) return { success: false, error: 'Milestone not found.' };
    const [removed] = rc.milestones.splice(idx, 1);
    addCampaignAuditLog(adminUser, 'MILESTONE_DELETED', `Deleted milestone ${removed.id} (${removed.targetReferrals} referrals)`);
    saveDb();
    return { success: true, milestones: rc.milestones };
  }

  return { success: false, error: 'Invalid milestone action.' };
}

export function getAdminFraudReviews({ status = 'ALL', page = 1, limit = 25 }) {
  const rc = ensureCampaignInitialized();
  let list = [...rc.fraudReviews];
  if (status && status !== 'ALL') {
    list = list.filter(f => f.status === status);
  }
  list.sort((a, b) => b.riskScore - a.riskScore || b.createdAt - a.createdAt);
  const total = list.length;
  const start = (Math.max(1, page) - 1) * limit;
  return { items: list.slice(start, start + limit), total, page, limit };
}

export function resolveAdminFraudReview({ reviewId, status, adminUser = 'Master Admin' }) {
  const rc = ensureCampaignInitialized();
  const review = rc.fraudReviews.find(f => f.id === reviewId);
  if (!review) return { success: false, error: 'Fraud review not found.' };
  review.status = status;
  review.reviewedBy = adminUser;
  review.updatedAt = Date.now();
  if (review.referralId) {
    const ref = rc.referrals.find(r => r.id === review.referralId);
    if (ref && status === 'CONFIRMED_FRAUD') {
      ref.status = 'REJECTED';
      ref.rejectedAt = Date.now();
      ref.rejectionReason = `Confirmed fraud by ${adminUser}: ${(review.flags || []).join(', ')}`;
      syncRowToSupabase('campaign_referrals', toSupabaseReferralRow(ref));
    }
  }
  addCampaignAuditLog(adminUser, 'FRAUD_REVIEW_RESOLVED', `Fraud review ${reviewId} marked as ${status}`);
  persistCampaignSnapshot(true);
  return { success: true, review };
}

export function exportAdminCampaignCsv() {
  const rc = ensureCampaignInitialized();
  const header = 'ReferralID,ReferrerID,ReferrerUsername,ReferredID,ReferredUsername,Status,CompletedTasks,RiskScore,Flags,JoinedAt,ValidatedAt,RejectionReason\n';
  const rows = rc.referrals.map(r => [
    r.id,
    r.referrerId,
    `"${(r.referrerUsername || '').replace(/"/g, '""')}"`,
    r.referredId,
    `"${(r.referredUsername || r.referredFullName || '').replace(/"/g, '""')}"`,
    r.status,
    r.completedTasksCount || 0,
    r.riskScore || 0,
    `"${(r.fraudFlags || []).join('|')}"`,
    new Date(r.joinedAt).toISOString(),
    r.validatedAt ? new Date(r.validatedAt).toISOString() : '',
    `"${(r.rejectionReason || '').replace(/"/g, '""')}"`,
  ].join(','));
  return header + rows.join('\n');
}
