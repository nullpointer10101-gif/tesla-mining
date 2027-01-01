// Bulletproof Crash Guard: Prevent Node from exiting on unhandled socket errors or API drops
process.on('uncaughtException', (err) => {
  console.error('[CRITICAL CRASH GUARD] Uncaught Exception trapped, server kept online:', err?.message || err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[CRITICAL CRASH GUARD] Unhandled Rejection trapped, server kept online:', reason?.message || reason);
});

import crypto from 'crypto';
import express from 'express';
import cors from 'cors';
import compression from 'compression';
import { AILAB_MATH } from './constants.js';
import { supabase, isSupabaseConfigured } from './supabase.js';
import {
  db,
  saveDb,
  getUser,
  ensureUser,
  calculateLiveTokens,
  harvestUserTokens,
  getEffectiveMath,
  addAuditLog,
  adjustUser,
  banUser,
  unbanUser,
  isUserBanned,
  deleteUser,
  harvestAll,
  addScheduledBroadcast,
  cancelScheduledBroadcast,
  deleteScheduledBroadcast,
  recordBroadcastHistory,
  executeGlobalAirdrop,
  getDailyAdStats,
  getDailyStoryStats,
  syncDepositToSupabase,
  syncPayoutToSupabase,
  reconcileDepositsAndPayouts,
  syncTaskToSupabase,
  deleteTaskFromSupabase,
  syncCampaignToSupabase,
  deleteCampaignFromSupabase,
  initSupabaseSync,
  syncRecentUsersFromSupabase,
  createAutomatedBackup,
  syncUserImmediatelyToSupabase,
  isBannedTask,
  withUserLock,
  ensureDbReady,
  flushSaveDb,
} from './db.js';
import { startBot, BOT_CONFIG, setPayoutChannel, setInfoChannel, setAdminTelegramId, broadcastTelegramMessage, stopAllActiveBroadcasts, getBroadcastTargetIds, sendChannelPost, sendReferralJoinNotification, sendAdminDepositNotification, sendAdminCampaignClaimNotification, handleTelegramUpdate, tgRequest, checkAndNotifyExpiredSessions, sendSessionExpiryAlertToUser, formatTelegramHtml, TELEGRAM_MESSAGE_EFFECTS, formatButtonWithCustomEmoji, BUTTON_EMOJI_MAP } from './bot.js';
import {
  startDepositWatcher,
  getDepositWatcherStatus,
  scanAllChains,
  autoVerifyTxHash,
  creditUserDeposit,
  registerDepositIntent,
  notifyDepositActivity,
  verifyDepositOnDemand,
  isTxHashAlreadyUsed,
} from './depositWatcher.js';
import { PREBUILT_TEMPLATES } from './templates.js';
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
  adminCreditQualifiedReferrals,
  updateAdminCampaignConfig,
  manageAdminMilestone,
  getAdminFraudReviews,
  resolveAdminFraudReview,
  exportAdminCampaignCsv,
} from './referralCampaign.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(compression({ threshold: 256, level: 6 }));
app.use(express.json());

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

// Fast health check (no DB cold-start wait needed)
app.get('/api/ping', (req, res) => {
  res.json({ ok: true });
});

app.get('/api/health/db', async (req, res) => {
  const expectedSecret = process.env.ADMIN_SECRET;
  if (!expectedSecret || (req.query.secret || req.headers['x-admin-secret']) !== expectedSecret) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    const { data, error } = await supabase.from('users').select('telegram_id, power').eq('telegram_id', '6446145632').maybeSingle();
    res.json({ ok: !error, error: error?.message || null, hasData: Boolean(data), usersInCache: Object.keys(db.users || {}).length });
  } catch (e) {
    res.status(500).json({ ok: false, error: e?.message || String(e) });
  }
});

if (IS_SERVERLESS) {
  app.use(async (req, res, next) => {
    try {
      await ensureDbReady();
    } catch (e) {
      console.error('[Serverless DB Init Error]:', e?.message || e);
    }
    const origJson = res.json.bind(res);
    res.json = (body) => {
      flushSaveDb().catch(() => {}).finally(() => origJson(body));
      return res;
    };
    next();
  });
}

// Telegram Bot Webhook endpoint (used on Vercel / serverless deployments)
app.post('/api/telegram-webhook', async (req, res) => {
  try {
    await ensureDbReady();
    await handleTelegramUpdate(req.body);
    await flushSaveDb();
  } catch (err) {
    console.error('[Telegram Webhook Error]:', err?.message || err);
  }
  res.status(200).json({ ok: true });
});

// One-click Telegram Webhook registration + Bot profile sync
app.all('/api/telegram-setup-webhook', async (req, res) => {
  const secret = req.headers['x-admin-secret'] || req.query.secret || req.body?.secret;
  const expectedSecret = process.env.ADMIN_SECRET;
  if (!expectedSecret || secret !== expectedSecret) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const proto = req.headers['x-forwarded-proto'] || 'https';
    const webhookUrl = req.query.url || req.body?.url || `${proto}://${host}/api/telegram-webhook`;

    const setRes = await tgRequest('setWebhook', {
      url: webhookUrl,
      drop_pending_updates: false,
      allowed_updates: ['message', 'callback_query'],
    });
    await tgRequest('setMyDescription', {
      description:
`⚡ Welcome to Tesla Mining!

💸 Start mining, sell your Tesla tokens, and turn your production into real withdrawable cash!

🎁 Free +5,000 Power welcome bonus waiting for you!

👇 Tap the START button below to activate your miner!`
    });
    await tgRequest('setMyShortDescription', {
      short_description: '⚡ Mine Tesla tokens and earn real withdrawable USD! Tap Start to begin!'
    });
    await tgRequest('setChatMenuButton', {
      menu_button: {
        type: 'web_app',
        text: '⚡ Launch Tesla Mining',
        web_app: { url: `${BOT_CONFIG.webAppUrl}?v=2.2` }
      }
    });
    res.json({ ok: true, webhookUrl, telegram: setRes });
  } catch (err) {
    res.status(500).json({ error: err?.message || 'Failed to setup webhook' });
  }
});

// Serverless Cron endpoint for DepositWatcher + 6h Session Expiry Alerts + Payout Channel Auto-Mirror
app.all('/api/cron/tick', async (req, res) => {
  const cronSecret = (process.env.CRON_SECRET || '').trim();
  if (cronSecret) {
    const provided = (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : '') || req.headers['x-cron-secret'] || '';
    if (!safeSecretEquals(provided, cronSecret)) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  }
  try {
    await ensureDbReady();
    const results = { depositsScanned: false, sessionsChecked: false, payoutMirrored: false };
    try {
      await scanAllChains();
      results.depositsScanned = true;
    } catch (e) {
      results.depositError = e?.message || String(e);
    }
    try {
      await checkAndNotifyExpiredSessions();
      results.sessionsChecked = true;
    } catch (e) {
      results.sessionError = e?.message || String(e);
    }
    try {
      if (db.settings?.autoMirror?.enabled && db.settings?.autoMirror?.autoCheck !== false) {
        const mirrorRes = await mirrorLatestPayoutProof(false);
        results.payoutMirrored = Boolean(mirrorRes?.success);
        results.mirrorReason = mirrorRes?.reason || null;
      }
    } catch (e) {
      results.mirrorError = e?.message || String(e);
    }
    await flushSaveDb();
    res.json({ ok: true, ...results, timestamp: Date.now() });
  } catch (err) {
    res.status(500).json({ error: err?.message || 'Cron tick failed' });
  }
});

// 1. Config endpoint (cached 5 min on client/CDN to save Render bandwidth)
app.get('/api/config', (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
  const math = getEffectiveMath();
  res.json({
    math,
    networks: math.DEPOSIT_NETWORKS || AILAB_MATH.DEPOSIT_NETWORKS,
  });
});

// 1b. Public System Status (no-store so toggling maintenance ON/OFF takes effect immediately worldwide)
app.get('/api/system/status', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.json({
    maintenance: db.maintenance || { active: false, message: '' },
    announcement: db.announcement || { active: false, message: '', type: 'info', link: '' },
    timestamp: Date.now(),
  });
});

// 1c. Telegram Webhook Endpoint (Instantly processes updates & wakes Render on user interactions)
app.post('/api/telegram-webhook', async (req, res) => {
  try {
    const update = req.body;
    if (update) {
      handleTelegramUpdate(update).catch(err => {
        console.error('[Telegram Webhook] Async error:', err.message);
      });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('[Telegram Webhook] Error:', err.message);
    return res.status(200).json({ ok: true });
  }
});

// Cutoff timestamp for withdrawal verification: deposits made BEFORE this timestamp do NOT unlock withdrawals.
// Only fresh deposits of at least 3.00 USDT made from now onwards qualify!
export const WITHDRAWAL_UNLOCK_CUTOFF = 1793018800000;

// Per-user custom required deposit target overrides (keeps withdrawal locked until target is reached)
const USER_REQUIRED_DEPOSIT_OVERRIDES = {
  '8592876657': 60.00, // MD Jalal: $35 deposited + $25 required = $60 target ($25.00 remaining)
  '1407195037': 40.00, // Abidemi Oluwaseun: $20 deposited + $20 1-time confirm = $40 target ($20.00 remaining)
};

export function getRequiredDepositTargetUsd(user) {
  const tid = String(user?.telegramId || '').trim();
  if (tid && USER_REQUIRED_DEPOSIT_OVERRIDES[tid] !== undefined) {
    return USER_REQUIRED_DEPOSIT_OVERRIDES[tid];
  }
  const dep = Math.max(0, Number(user?.totalDepositedUsd || 0));
  // Base min verification is $5.00 USDT; if deposited >= $5, require 2x of their deposit infinitely
  if (dep < 5) return 5.00;
  return Number((dep * 2).toFixed(2));
}

export function isWithdrawalUnlockedForUser(user) {
  if (!user) return false;
  const dep = Math.max(0, Number(user.totalDepositedUsd || 0));
  const target = getRequiredDepositTargetUsd(user);
  return dep >= target;
}

export function getQualifiedDirectReferralsCount(telegramId, user) {
  const myId = String(telegramId).trim();
  const myRefCode = String(user?.referralCode || '').trim();
  let count = 0;

  for (const u of Object.values(db.users || {})) {
    const uId = String(u.telegramId || '').trim();
    if (!uId || uId === myId) continue;
    const refBy = String(u.referredBy || '').trim();
    // Only direct referrals (Level 1)
    if (refBy === myId || (myRefCode && refBy === myRefCode)) {
      // 1. Must open mini app (user exists in db.users)
      // 2. Joins payout channel
      const joinedChannel = Boolean(u.claimedChannelBonus || u.joinedChannel || u.joinedPayoutChannel);
      // 3. Starts mining
      const startedMining = Boolean(u.isAgentActive || (u.agentStartedAt && u.agentStartedAt > 0) || (u.lastHarvestAt && u.lastHarvestAt > 0) || (u.power && u.power > 100));

      if (joinedChannel && startedMining) {
        count++;
      }
    }
  }
  return count;
}

// 2. User info endpoint
app.get('/api/user/:telegramId', async (req, res) => {
  const { telegramId } = req.params;
  const existedBeforeRequest = Boolean(db.users[String(telegramId)] && !db.users[String(telegramId)]._isPlaceholder);
  const user = await ensureUser(telegramId);
  if (isSupabaseConfigured() && /^\d{6,12}$/.test(String(telegramId)) && user?._isPlaceholder && !user?._isHydrated) {
    return res.status(503).json({
      error: 'Database sync in progress, please retry in a moment.',
      retryable: true,
    });
  }

  // Handle campaign tracking if passed in query param
  const startParam = req.query.startapp || req.query.start;
  if (startParam && String(startParam).trim()) {
    const rawParam = String(startParam).trim();
    const isCamp = rawParam.startsWith('c_') || rawParam.startsWith('camp_');
    const campSlug = rawParam.replace(/^(c_|camp_)/i, '').trim().toLowerCase();
    const matchedCamp = (db.campaigns || []).find(c =>
      c.slug.toLowerCase() === campSlug || c.slug.toLowerCase() === rawParam.toLowerCase()
    );
    if (isCamp || matchedCamp) {
      const finalSlug = matchedCamp ? matchedCamp.slug : campSlug;
      user.campaignId = finalSlug;
      user.campaign = finalSlug;
      saveDb(user);
    }
  }

  // Auto-link referral if passed in query param (reward and count deferred until channel verification)
  const refCode = req.query.startapp || req.query.start || req.query.referredBy;
  const isReferralRush = refCode && /^(rr_|rush_)/i.test(String(refCode).trim());
  if (isReferralRush) {
    try {
      const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || 'unknown';
      const userAgent = req.headers['user-agent'] || 'unknown';
      registerCampaignReferral({
        referrerId: String(refCode).trim(),
        referredId: String(telegramId),
        source: 'webapp_startapp',
        ip: clientIp,
        userAgent,
        referredUser: user,
        existedBeforeLink: existedBeforeRequest,
      });
    } catch (e) {
      console.error('[ReferralRush] WebApp registration error:', e?.message);
    }
  }
  if (refCode && String(refCode).trim() && !user.campaignId && !isReferralRush) {
    const rawRef = String(refCode).trim();
    const cleanRef = rawRef.replace(/^ref_/, '');
    if (cleanRef && cleanRef !== String(telegramId) && !user.referredBy) {
      let referrer = db.users[rawRef] || db.users[cleanRef];
      if (!referrer) {
        referrer = Object.values(db.users || {}).find(
          u => u.referralCode === rawRef || u.referralCode === cleanRef || String(u.telegramId) === rawRef || String(u.telegramId) === cleanRef
        );
      }
      const actualReferrerId = referrer ? String(referrer.telegramId) : cleanRef;
      if (actualReferrerId !== String(telegramId)) {
        user.referredBy = actualReferrerId;
        saveDb(user);

        if (!db.referrals) db.referrals = [];
        const existingRef = db.referrals.find(
          r => String(r.referrerId) === actualReferrerId && String(r.referredId) === String(telegramId)
        );
        if (!existingRef) {
          db.referrals.push({
            id: `ref_${telegramId}`,
            referrerId: actualReferrerId,
            referredId: String(telegramId),
            name: user.fullName || user.username || `Miner #${String(telegramId).slice(-4)}`,
            level: 1,
            commissionEarnedTokens: 0,
            commissionEarnedUsd: 0.0,
            verified: Boolean(user.claimedChannelBonus || (user.power && user.power > 100) || (user.totalDepositedUsd && user.totalDepositedUsd > 0) || user.hasStartedBot),
            joinedAt: user.createdAt || Date.now(),
          });
        }
        console.log(`[Referral Linked] User ${telegramId} linked to referrer ${actualReferrerId}`);
      }
    }
  }
  const now = Date.now();
  if (user.isAgentActive && user.agentExpiresAt && now >= user.agentExpiresAt) {
    harvestUserTokens(user);
  }
  const math = getEffectiveMath();
  const pendingTokens = calculateLiveTokens(user);

  const dailyTokens = user.power * (math.DAILY_TOKENS_PER_POWER || (3000 / 30000));
  const dailyUsd = dailyTokens * math.USD_PER_TOKEN;
  const sessionDurationMs = math.SESSION_DURATION_MS;
  const isAgentMining = Boolean(user.isAgentActive && user.agentExpiresAt && user.agentExpiresAt > now);
  const agentExpiresAt = isAgentMining ? user.agentExpiresAt : 0;
  const remainingSeconds = isAgentMining ? Math.max(0, Math.floor((agentExpiresAt - now) / 1000)) : 0;
  const isBanned = isUserBanned(telegramId);
  const adStats = getDailyAdStats(user);

  // Dynamic withdrawal unlock verification: $5.00 min base, or 2x of current deposit (>= $5)
  const isWithdrawUnlocked = isWithdrawalUnlockedForUser(user);
  const currentDep = Math.max(0, Number(user.totalDepositedUsd || 0));
  const requiredTarget = getRequiredDepositTargetUsd(user);
  const remainingDepositUsd = Math.max(0, Number((requiredTarget - currentDep).toFixed(2)));

  res.json({
    ...user,
    claimedTasks: user.claimedTasks || [],
    hasStartedBot: Boolean(user.hasStartedBot),
    isBanned,
    banInfo: isBanned ? db.bannedUsers[String(telegramId)] : null,
    agentExpiresAt,
    remainingSeconds,
    sessionDurationMs,
    pendingTokens,
    totalTokens: user.tokens + pendingTokens,
    dailyTokens,
    dailyUsd,
    withdrawalUnlocked: isWithdrawUnlocked,
    verifiedDepositNow: currentDep,
    requiredDepositUsd: requiredTarget,
    remainingDepositUsd,
    specialWithdrawalRule: !isWithdrawUnlocked ? {
      active: true,
      requiredDepositUsd: requiredTarget,
      remainingDepositUsd,
      currentDepositedUsd: currentDep,
      network: 'USDT_BEP20',
      title: 'Account Verification Required',
      message: `Deposit ${requiredTarget.toFixed(2)} USDT (${remainingDepositUsd.toFixed(2)} USDT remaining) to verify your on-chain wallet and unlock withdrawals.`
    } : null,
    dailyAds: {
      date: adStats.date,
      count: adStats.count || 0,
      maxDaily: 40,
      remaining: Math.max(0, 40 - (adStats.count || 0)),
      rewardPower: 25,
      lastWatchedAt: adStats.lastWatchedAt || 0,
      cooldownRemaining: Math.max(0, Math.ceil((7000 - (Date.now() - (adStats.lastWatchedAt || 0))) / 1000)),
    },
    dailyStory: getDailyStoryStats(user),
  });
});


// 3. Agent: Start / Stop cycle (6 Hours Session)
app.post('/api/agent/start', async (req, res) => {
  const { telegramId } = req.body;
  if (!telegramId) return res.status(400).json({ error: 'telegramId is required' });
  if (isUserBanned(telegramId)) return res.status(403).json({ error: 'Account suspended.' });
  const user = await ensureUser(telegramId);

  // Harvest existing tokens first
  harvestUserTokens(user);
  const now = Date.now();
  user.isAgentActive = true;
  user.agentStartedAt = now;
  user.agentExpiresAt = now + AILAB_MATH.SESSION_DURATION_MS;
  user.lastHarvestAt = now;
  user.sessionExpiryAlertSentFor = null;
  saveDb(user);
  await syncUserImmediatelyToSupabase(user);

  res.json({
    success: true,
    message: 'Mining agent activated for 6 hours!',
    user,
    agentExpiresAt: user.agentExpiresAt,
    remainingSeconds: Math.floor(AILAB_MATH.SESSION_DURATION_MS / 1000),
  });
});

// 3.1 One-time channel verification & 500 Power bonus claim (locked against race-condition double claims)
app.post('/api/user/claim-channels', async (req, res) => {
  const { telegramId } = req.body;
  if (!telegramId) return res.status(400).json({ success: false, error: 'telegramId is required' });
  const tid = String(telegramId).trim();
  if (isUserBanned(tid)) return res.status(403).json({ success: false, error: 'Account suspended.' });

  return withUserLock(tid, async () => {
  const user = await ensureUser(tid);
  if (user.claimedChannelBonus || (user.power && user.power > 100) || (user.totalDepositedUsd && user.totalDepositedUsd > 0)) {
    user.claimedChannelBonus = true;
    saveDb(user);
    return res.status(400).json({
      success: false,
      alreadyClaimed: true,
      error: 'You have already claimed your 500 Power bonus!',
    });
  }

  // Cross-check immutable Supabase transaction ledger to prevent duplicate claims across server deploys
  const bonusClaimTxId = `tx_channel_bonus_${tid}`;
  if (isSupabaseConfigured()) {
    try {
      const { data: existingTx } = await supabase.from('transactions')
        .select('id')
        .eq('telegram_id', tid)
        .eq('id', bonusClaimTxId)
        .maybeSingle();
      if (existingTx) {
        user.claimedChannelBonus = true;
        saveDb(user);
        return res.status(400).json({
          success: false,
          alreadyClaimed: true,
          error: 'You have already claimed your 500 Power bonus!',
        });
      }
    } catch (_) {}
  }

  // Harvest pending tokens before modifying power hashrate
  harvestUserTokens(user);
  user.power = (user.power || 100) + 500;
  user.claimedChannelBonus = true;
  user.channelBonusClaimedAt = Date.now();

  // Permanently record transaction in Supabase
  if (isSupabaseConfigured()) {
    try {
      await supabase.from('transactions').upsert([{
        id: bonusClaimTxId,
        telegram_id: tid,
        type: 'CHANNEL_BONUS_CLAIM',
        power_gained: 500,
        amount_usd: 0,
        tokens_sold: 0,
        usd_gained: 0,
        bonus_power: 500,
        created_at: Date.now()
      }], { onConflict: 'id' });
    } catch (e) {
      console.warn('[Channel Bonus] Supabase tx sync:', e.message);
    }
  }

  // Process referral reward NOW that user completed channel verification (dismissing bots)
  if (user.referredBy && !user.referralRewarded) {
    const rawRef = String(user.referredBy).trim();
    let referrer = db.users[rawRef];
    if (!referrer) {
      referrer = Object.values(db.users || {}).find(
        u => u.referralCode === rawRef || String(u.telegramId) === rawRef
      );
    }
    if ((!referrer || !referrer._isHydrated) && /^\d{6,12}$/.test(rawRef)) {
      referrer = await ensureUser(rawRef);
    }

    const actualReferrerId = referrer ? String(referrer.telegramId) : rawRef;
    if (actualReferrerId && actualReferrerId !== String(telegramId)) {
      if (!db.referrals) db.referrals = [];
      const joinerName = user.fullName || user.username || `Miner #${String(telegramId).slice(-4)}`;

      const existingRef = db.referrals.find(
        r => String(r.referrerId) === actualReferrerId && String(r.referredId) === String(telegramId)
      );

      if (existingRef) {
        existingRef.verified = true;
        existingRef.name = joinerName;
      } else {
        db.referrals.push({
          id: `ref_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          referrerId: actualReferrerId,
          referredId: String(telegramId),
          name: joinerName,
          level: 1,
          commissionEarnedTokens: 0,
          commissionEarnedUsd: 0.0,
          verified: true,
          joinedAt: Date.now(),
        });
      }

      // Award +250 Power to referrer
      if (referrer && !referrer._isPlaceholder) {
        harvestUserTokens(referrer);
        referrer.power = (referrer.power || 100) + AILAB_MATH.REFERRAL_JOIN_POWER;
        saveDb(referrer);
        await syncUserImmediatelyToSupabase(referrer);
      }

      user.referralRewarded = true;
      user.referralRewardedAt = Date.now();

      console.log(`[Referral Reward] User ${telegramId} verified channels! Referrer ${actualReferrerId} awarded +${AILAB_MATH.REFERRAL_JOIN_POWER} Power`);

      // Send instant Telegram verified notification to the referrer
      sendReferralJoinNotification(actualReferrerId, joinerName);
    }
  }

  saveDb(user);
  await syncUserImmediatelyToSupabase(user);

  addAuditLog(
    'CHANNEL_BONUS_CLAIMED',
    `User ${telegramId} joined required channels and claimed 500 Power bonus`,
    `User_${telegramId}`
  );

  res.json({
    success: true,
    message: '🎉 Congratulations! 500 Power has been successfully added to your Tesla Mining Farm!',
    powerGained: 500,
    newPower: user.power,
    user,
  });
  });
});

// 4. Power Store: Buy Power with USD balance
// Math: 1 USD = 10,000 Power
app.post('/api/power/buy', async (req, res) => {
  const { telegramId, usdAmount } = req.body;
  const amount = parseFloat(usdAmount);

  if (isNaN(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Invalid USD amount' });
  }

  return withUserLock(telegramId, async () => {
    if (isUserBanned(telegramId)) return res.status(403).json({ error: 'Account suspended.' });
    const user = await ensureUser(telegramId);
    if (user.usdBalance < amount) {
      return res.status(400).json({
        error: `Insufficient USD balance. You have $${user.usdBalance.toFixed(4)}, but need $${amount.toFixed(2)}. Please deposit first.`,
      });
    }

    // Harvest before increasing power
    harvestUserTokens(user);

    const powerGained = Math.floor(amount * AILAB_MATH.POWER_PER_USD);
    user._allowBalanceDecreaseUntil = Date.now() + 10000;
    user.usdBalance -= amount;
    user.power += powerGained;

    // Log transaction
    db.transactions.push({
      id: `tx_${Date.now()}`,
      telegramId: user.telegramId,
      type: 'POWER_PURCHASE',
      amountUsd: amount,
      powerGained,
      timestamp: Date.now(),
    });
    saveDb(user);
    await syncUserImmediatelyToSupabase(user);

    res.json({
      success: true,
      message: `Successfully purchased ${powerGained.toLocaleString()} Power!`,
      powerGained,
      user,
    });
  });
});

// 5. Swap: Sell Tokens to USD balance
// Math: 100 Tokens = 0.01 USD (1 Token = 0.0001 USD)
app.post('/api/tokens/sell', async (req, res) => {
  const { telegramId, tokenAmount } = req.body;
  return withUserLock(telegramId, async () => {
    if (isUserBanned(telegramId)) return res.status(403).json({ error: 'Account suspended.' });
    const user = await ensureUser(telegramId);
    harvestUserTokens(user);

    let amount = tokenAmount ? parseFloat(tokenAmount) : user.tokens;
    if (isNaN(amount) || amount <= 0) {
      amount = user.tokens;
    }

    // Gracefully cap at user's available token balance to prevent client/server clock discrepancy
    if (amount > user.tokens) {
      amount = user.tokens;
    }

    if (amount <= 0) {
      return res.status(400).json({ error: 'No tokens available to exchange yet' });
    }

    const usdGained = amount * AILAB_MATH.USD_PER_TOKEN;
    user._allowBalanceDecreaseUntil = Date.now() + 10000;
    user.tokens -= amount;
    user.usdBalance += usdGained;

    db.transactions.push({
      id: `tx_${Date.now()}`,
      telegramId: user.telegramId,
      type: 'TOKEN_SELL',
      tokensSold: amount,
      usdGained,
      timestamp: Date.now(),
    });
    saveDb(user);
    await syncUserImmediatelyToSupabase(user);

    res.json({
      success: true,
      message: `Exchanged ${amount.toFixed(5)} tokens for $${usdGained.toFixed(5)} USD!`,
      usdGained,
      user,
    });
  });
});

// 6. Reinvest USD balance to Power (+5% bonus, 0% commission, min 1 USDT)
app.post('/api/reinvest', async (req, res) => {
  const { telegramId, amountUsd } = req.body;
  return withUserLock(telegramId, async () => {
    if (isUserBanned(telegramId)) return res.status(403).json({ error: 'Account suspended.' });
    const user = await ensureUser(telegramId);
    harvestUserTokens(user);

    const amount = amountUsd ? parseFloat(amountUsd) : user.usdBalance;
    if (isNaN(amount) || amount < AILAB_MATH.MIN_REINVEST_USD) {
      return res.status(400).json({
        error: `Minimum reinvest amount is 1 USDT ($${AILAB_MATH.MIN_REINVEST_USD.toFixed(2)} USD)`,
      });
    }

    if (user.usdBalance < amount) {
      return res.status(400).json({ error: 'Insufficient USD balance' });
    }

    // Standard power: 10,000 Power per $1.00 USD
    // +5% bonus: 10,500 Power per $1.00 USD
    const basePower = amount * AILAB_MATH.POWER_PER_USD;
    const bonusPower = Math.floor(basePower * (AILAB_MATH.REINVEST_BONUS_PERCENT / 100));
    const totalPowerGained = basePower + bonusPower;

    user._allowBalanceDecreaseUntil = Date.now() + 10000;
    user.usdBalance -= amount;
    user.power += totalPowerGained;
    user.totalReinvestedUsd = (user.totalReinvestedUsd || 0) + amount;

    db.transactions.push({
      id: `tx_${Date.now()}`,
      telegramId: user.telegramId,
      type: 'REINVEST',
      amountUsd: amount,
      powerGained: totalPowerGained,
      bonusPower,
      timestamp: Date.now(),
    });
    saveDb(user);
    await syncUserImmediatelyToSupabase(user);

    res.json({
      success: true,
      message: `Reinvested $${amount.toFixed(2)} USD! Received ${totalPowerGained.toLocaleString()} Power (+${bonusPower.toLocaleString()} Bonus Power ✨)`,
      totalPowerGained,
      bonusPower,
      user,
    });
  });
});

// 7. Deposit: Generate deposit details
app.post('/api/deposit/create', async (req, res) => {
  const { telegramId, networkId } = req.body;
  const user = await ensureUser(telegramId);
  const network = AILAB_MATH.DEPOSIT_NETWORKS.find(n => n.id === networkId) || AILAB_MATH.DEPOSIT_NETWORKS[0];

  res.json({
    depositId: `dep_${Date.now()}`,
    network: network.id,
    networkName: network.network,
    address: network.address,
    minDepositUsd: network.minDepositUsd,
    qrData: `${network.symbol.toLowerCase()}:${network.address}`,
  });
});

// 7b. Register active deposit session (Zero hash, zero memo needed)
app.post('/api/deposit/intent', (req, res) => {
  const { telegramId, networkId, amountUsd } = req.body;
  if (!telegramId || !/^\d{5,15}$/.test(String(telegramId).trim())) {
    return res.status(400).json({ error: 'Valid telegramId required' });
  }
  if (isUserBanned(telegramId)) {
    return res.status(403).json({ error: 'Account suspended.' });
  }
  registerDepositIntent(telegramId, networkId, amountUsd);
  res.json({ success: true, message: 'Deposit session active' });
});

// 8. Automated Deposit Verification & Blockchain Confirmation
app.post('/api/deposit/verify', async (req, res) => {
  try {
    const { telegramId, networkId, txHash, amountUsd } = req.body;
    if (!telegramId || !/^\d{5,15}$/.test(String(telegramId).trim())) {
      return res.status(400).json({ error: 'Valid telegramId is required' });
    }
    if (isUserBanned(telegramId)) {
      return res.status(403).json({ error: 'Account suspended.' });
    }
    const amount = parseFloat(amountUsd || 1.0);

    if (isNaN(amount) || amount < AILAB_MATH.MIN_DEPOSIT_USD) {
      return res.status(400).json({
        error: `Minimum deposit is $${AILAB_MATH.MIN_DEPOSIT_USD.toFixed(2)} USD`,
      });
    }

    // STRICT ON-CHAIN CHECK: Refuses to credit if no real transaction exists!
    const result = await verifyDepositOnDemand({
      telegramId,
      networkId: networkId || 'GRAM',
      amountUsd: amount,
      txHash: txHash ? txHash.trim() : null,
    });

    res.json({
      success: true,
      message: `On-chain deposit confirmed! $${result.depositRecord.amountUsd.toFixed(2)} USD credited with +${result.powerGained.toLocaleString()} GH/s!`,
      depositRecord: result.depositRecord,
      user: result.user,
    });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Deposit verification failed' });
  }
});

// 8a. Real-time On-Chain TxHash Verification (Active Explorer Query)
app.post('/api/deposit/auto-verify', async (req, res) => {
  try {
    const { telegramId, networkId, txHash, amountUsd } = req.body;
    if (!telegramId || !/^\d{5,15}$/.test(String(telegramId).trim())) {
      return res.status(400).json({ error: 'Valid telegramId is required' });
    }
    if (isUserBanned(telegramId)) {
      return res.status(403).json({ error: 'Account suspended.' });
    }
    if (!txHash || !txHash.trim()) {
      return res.status(400).json({ error: 'Please enter transaction hash (TXID)' });
    }

    const result = await autoVerifyTxHash({
      telegramId,
      networkId: networkId || 'GRAM',
      txHash: txHash.trim(),
      amountUsd: parseFloat(amountUsd || 5.0),
    });

    res.json({
      success: true,
      message: `On-chain transaction confirmed! $${result.depositRecord.amountUsd.toFixed(2)} USD credited with +${result.powerGained.toLocaleString()} GH/s!`,
      depositRecord: result.depositRecord,
      user: result.user,
    });
  } catch (err) {
    res.status(400).json({ error: err.message || 'On-chain verification failed' });
  }
});

// 8b. Auto-Deposit Watcher Status (Admin ONLY — previously leaked live user IDs, amounts & TX hashes)
app.get('/api/admin/auto-deposit/status', requireAdminAuth, (req, res) => {
  res.json(getDepositWatcherStatus());
});

// 8c. Trigger Immediate Blockchain Scan (Admin ONLY)
app.post('/api/admin/auto-deposit/scan-now', requireAdminAuth, async (req, res) => {
  try {
    const scanResult = await scanAllChains();
    const status = getDepositWatcherStatus();
    res.json({
      success: true,
      message: `Scan complete: checked all chains, detected ${scanResult.detectedInScan} new deposits.`,
      scanResult,
      status,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 8b. Deposit: Simulate (PERMANENTLY DISABLED FOR SECURITY)
app.post('/api/deposit/simulate', (req, res) => {
  return res.status(403).json({ error: 'Endpoint permanently disabled' });
});

// 9. Deposit history
app.get('/api/deposit/history/:telegramId', (req, res) => {
  notifyDepositActivity();
  const { telegramId } = req.params;
  const tid = String(telegramId);
  const list = (db.deposits || []).filter(d => String(d.telegramId || d.telegram_id) === tid);
  res.json(list.slice().reverse());
});

// 10. Payout / Withdrawal Request
app.post('/api/payout/request', async (req, res) => {
  const { telegramId, networkId, address, amountUsd } = req.body;
  return withUserLock(telegramId, async () => {
    if (isUserBanned(telegramId)) return res.status(403).json({ error: 'Account suspended.' });
    const user = await ensureUser(telegramId);
    const amount = parseFloat(amountUsd);

  if (isNaN(amount) || amount < AILAB_MATH.MIN_PAYOUT_USD) {
    return res.status(400).json({ error: `Minimum payout is $${AILAB_MATH.MIN_PAYOUT_USD.toFixed(2)} USD` });
  }

  // Account Verification Rule: $5.00 USDT base min, or 2x of current deposit (>= $5)
  const isVerified = isWithdrawalUnlockedForUser(user);
  if (!isVerified) {
    const reqTarget = getRequiredDepositTargetUsd(user);
    const curDep = Math.max(0, Number(user.totalDepositedUsd || 0));
    const remDep = Math.max(0, Number((reqTarget - curDep).toFixed(2)));
    return res.status(403).json({
      error: `Account Verification Required: Deposit $${reqTarget.toFixed(2)} USDT ($${remDep.toFixed(2)} USDT remaining) to verify on-chain wallet and unlock withdrawals.`,
      requiresVerification: true,
      requiredDepositUsd: reqTarget,
      remainingDepositUsd: remDep,
      currentDepositedUsd: curDep,
      network: 'USDT_BEP20'
    });
  }

  if (!address || address.trim().length < 8) {
    return res.status(400).json({ error: 'Please enter a valid wallet address' });
  }

  if (user.usdBalance < amount) {
    return res.status(400).json({ error: 'Insufficient USD balance' });
  }

  user._allowBalanceDecreaseUntil = Date.now() + 10000;
  user.usdBalance -= amount;
  user.totalWithdrawnUsd = (user.totalWithdrawnUsd || 0) + amount;

  const payoutRecord = {
    id: `payout_${Date.now()}`,
    telegramId: user.telegramId,
    network: networkId,
    address,
    amountUsd: amount,
    status: 'PROCESSING',
    timestamp: Date.now(),
  };

  db.payouts.push(payoutRecord);
  saveDb(user);
  await syncUserImmediatelyToSupabase(user);
  syncPayoutToSupabase(payoutRecord);

    res.json({
      success: true,
      message: `Payout request of $${amount.toFixed(4)} USD submitted!`,
      payoutRecord,
      user,
    });
  });
});

// 11. Payout history
app.get('/api/payout/history/:telegramId', (req, res) => {
  const { telegramId } = req.params;
  const list = db.payouts.filter(p => p.telegramId === String(telegramId));
  res.json(list.reverse());
});

// 12. Tasks - Only actual external deposit money shows in Top Up task, filter out claimed tasks
const PROMOTER_ROUND_SUFFIX = '_r3';
const isPromoterTaskObj = (t) => Boolean(
  t &&
  t.category !== 'referral' &&
  t.category !== 'deposit' &&
  !String(t.id || '').startsWith('task_invite_') &&
  !String(t.id || '').startsWith('task_ref_') &&
  t.id !== 'task_topup_5' &&
  t.id !== 'task_reinvest_5' &&
  (t.link || t.category === 'promoter' || t.category === 'follow' || t.category === 'social')
);
const getTaskClaimKey = (t) => (isPromoterTaskObj(t) ? `${t.id}${PROMOTER_ROUND_SUFFIX}` : String(t.id));

app.get('/api/tasks/:telegramId', async (req, res) => {
  const { telegramId } = req.params;
  const user = await ensureUser(telegramId);
  const actualDeposited = user.totalDepositedUsd || 0;
  const actualReinvested = user.totalReinvestedUsd || 0;
  const claimed = user.claimedTasks || [];

  const dynamicTasks = (db.tasks || [])
    .filter(t => t.active !== false && !isBannedTask(t) && (!t.maxClicks || t.maxClicks <= 0 || (t.clicks || 0) < t.maxClicks))
    .map(t => {
      const isClaimed = claimed.includes(getTaskClaimKey(t));
      if (t.id === 'task_topup_5') {
        const current = Math.min(t.target, actualDeposited);
        return {
          ...t,
          claimed: isClaimed,
          current: Number(current.toFixed(2)),
          completed: current >= t.target,
        };
      }
      if (t.id === 'task_reinvest_5') {
        const current = Math.min(t.target, actualReinvested);
        return {
          ...t,
          claimed: isClaimed,
          current: Number(current.toFixed(2)),
          completed: current >= t.target,
        };
      }
      if (t.category === 'referral' || t.id.startsWith('task_invite_') || t.id.startsWith('task_ref_')) {
        const qualifiedCount = getQualifiedDirectReferralsCount(telegramId, user);
        const current = Math.min(t.target || 1, qualifiedCount);
        return {
          ...t,
          claimed: isClaimed,
          current,
          completed: current >= (t.target || 1),
        };
      }
      return { ...t, claimed: isClaimed };
    });

  res.json(dynamicTasks);
});

// 12.1 Public Tasks list (show all active tasks to all users)
app.get('/api/tasks', async (req, res) => {
  const tgId = req.query.telegramId;
  if (tgId) {
    res.setHeader('Cache-Control', 'no-store');
  } else {
    res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');
  }
  const activeTasks = (db.tasks || []).filter(
    t => t.active !== false && !isBannedTask(t) && (!t.maxClicks || t.maxClicks <= 0 || (t.clicks || 0) < t.maxClicks)
  );
  if (tgId) {
    const user = await ensureUser(tgId);
    const claimed = user.claimedTasks || [];
    return res.json(activeTasks.map(t => ({ ...t, claimed: claimed.includes(getTaskClaimKey(t)) })));
  }
  res.json(activeTasks);
});

// 12.1b Track task click / link visit
// 12.1b Track task click / link visit (unique user delivery tracking)
app.post('/api/tasks/click', (req, res) => {
  const { taskId, telegramId } = req.body;
  if (!taskId) return res.status(400).json({ error: 'taskId required' });
  const task = (db.tasks || []).find(t => t.id === taskId);
  if (task) {
    if (!task.deliveredUsers) task.deliveredUsers = [];
    const uid = telegramId ? String(telegramId) : null;
    if (uid) {
      if (!task.deliveredUsers.includes(uid)) {
        task.deliveredUsers.push(uid);
        task.clicks = task.deliveredUsers.length;
        saveDb();
        syncTaskToSupabase(task);
      }
    } else {
      task.clicks = (task.clicks || 0) + 1;
      saveDb();
      syncTaskToSupabase(task);
    }
    return res.json({ success: true, clicks: task.clicks, maxClicks: task.maxClicks || 0 });
  }
  res.status(404).json({ error: 'Task not found' });
});

// 12.2 Claim Task Reward & Permanently Hide (Secured against arbitrary rewardPower injection & duplicate claims)
const taskClaimLocks = new Set();
app.post('/api/tasks/claim', async (req, res) => {
  const { telegramId, taskId } = req.body;
  if (!telegramId || !taskId) {
    return res.status(400).json({ error: 'Missing telegramId or taskId' });
  }

  // Reject any internal lock, campaign, or non-task keys
  const tid = String(taskId);
  const uid = String(telegramId);
  if (tid.startsWith('session_alert_') || tid.startsWith('mirror_post_') || tid.startsWith('camp_') || tid.startsWith('test_') || tid === 'autoMirrorState') {
    return res.status(400).json({ error: 'Invalid task ID' });
  }

  const lockKey = `${uid}_${tid}`;
  if (taskClaimLocks.has(lockKey)) {
    return res.status(429).json({ error: 'Claim already in progress' });
  }
  taskClaimLocks.add(lockKey);

  try {
    // Verify task exists in official active tasks and is not banned
    const task = (db.tasks || []).find(t => t.id === tid && t.active !== false && !isBannedTask(t));
    if (!task || isBannedTask({ id: tid })) {
      return res.status(404).json({ error: 'Task not found, expired, or banned' });
    }

    // Strictly enforce server-verified reward (ignore client rewardPower input)
    const officialReward = Number(task.rewardPower || task.reward || 0);

    const user = await ensureUser(telegramId);
    if (!user.claimedTasks) user.claimedTasks = [];

    const isPromoter = isPromoterTaskObj(task);
    const claimKey = getTaskClaimKey(task);

    // Double-check Supabase transactions table (by id OR type) to prevent duplicate claims after server restarts
    const taskTxId = `tx_task_${claimKey}_${uid}`;
    let alreadyInSupabase = false;
    if (isSupabaseConfigured()) {
      try {
        const { data: existingTx } = await supabase
          .from('transactions')
          .select('id')
          .eq('telegram_id', uid)
          .or(`id.eq.${taskTxId},type.eq.TASK_CLAIM:${claimKey}`)
          .limit(1)
          .maybeSingle();
        if (existingTx) {
          alreadyInSupabase = true;
          if (!user.claimedTasks.includes(claimKey)) user.claimedTasks.push(claimKey);
        }
      } catch (_) {}
    }

    if (user.claimedTasks.includes(claimKey) || alreadyInSupabase || (!isPromoter && Array.isArray(task.deliveredUsers) && task.deliveredUsers.includes(uid))) {
      if (!user.claimedTasks.includes(claimKey)) user.claimedTasks.push(claimKey);
      try {
        recordQualifyingPromoterTask({ telegramId, task });
      } catch (_) {}
      return res.json({
        success: true,
        alreadyClaimed: true,
        claimedTasks: user.claimedTasks,
        power: user.power,
      });
    }

    user.claimedTasks.push(claimKey);
    if (officialReward > 0) {
      user.power = (user.power || 100) + officialReward;
    }
    // Track unique user delivery for promoter / campaign task
    if (!task.deliveredUsers) task.deliveredUsers = [];
    if (!task.deliveredUsers.includes(uid)) {
      task.deliveredUsers.push(uid);
      task.clicks = task.deliveredUsers.length;
      syncTaskToSupabase(task);
    }
    saveDb(user);
    syncUserImmediatelyToSupabase(user);

    // Permanently record task claim transaction in Supabase
    if (isSupabaseConfigured()) {
      try {
        await supabase.from('transactions').upsert([{
          id: taskTxId,
          telegram_id: uid,
          type: `TASK_CLAIM:${claimKey}`,
          power_gained: officialReward,
          amount_usd: 0,
          tokens_sold: 0,
          usd_gained: 0,
          bonus_power: officialReward,
          created_at: Date.now()
        }], { onConflict: 'id' });
      } catch (_) {}
    }

    addAuditLog('TASK_CLAIM', `User ${telegramId} claimed task ${tid} (+${officialReward} Power awarded)`, String(telegramId));

    // Referral Rush Campaign: Server-side verification of qualifying Promoter task
    let campaignQualification = null;
    try {
      campaignQualification = recordQualifyingPromoterTask({ telegramId, task });
    } catch (e) {
      console.error('[ReferralRush] Task qualification hook error:', e?.message);
    }

    return res.json({
      success: true,
      claimedTasks: user.claimedTasks,
      power: user.power,
      campaignQualification: campaignQualification ? {
        status: campaignQualification.status,
        completedTasksCount: campaignQualification.completedTasksCount,
      } : null,
    });
  } finally {
    taskClaimLocks.delete(lockKey);
  }
});

// 12.3 Watch Daily Ad & Earn Power (+25 Power each, 40 Ads = 1,000 Power total per day)
app.post('/api/tasks/watch-ad', async (req, res) => {
  const { telegramId } = req.body;
  if (!telegramId) {
    return res.status(400).json({ success: false, error: 'telegramId is required' });
  }

  if (isUserBanned(telegramId)) {
    return res.status(403).json({ success: false, error: 'User is banned' });
  }

  return withUserLock(telegramId, async () => {
  const user = await ensureUser(telegramId);
  const adStats = getDailyAdStats(user);

  const MAX_DAILY = 40;
  const REWARD_POWER = 25; // 40 ads * 25 = 1,000 Power total per day

  // Check 40 daily cap
  if (adStats.count >= MAX_DAILY) {
    return res.status(400).json({
      success: false,
      error: `Daily limit reached! You have completed all ${MAX_DAILY} ads today. Resets tomorrow at 00:00 UTC.`,
      count: adStats.count,
      remaining: 0,
      maxDaily: MAX_DAILY,
    });
  }

  // 20-second breakdown / cooldown between watching ads (allows ad networks to fill fresh inventory and prevents rate limiting)
  const COOLDOWN_MS = 7000;
  const now = Date.now();
  if (adStats.lastWatchedAt && (now - adStats.lastWatchedAt) < COOLDOWN_MS) {
    const waitSec = Math.ceil((COOLDOWN_MS - (now - adStats.lastWatchedAt)) / 1000);
    return res.status(429).json({
      success: false,
      cooldownRemaining: waitSec,
      error: `Ad cooldown active. Please wait ${waitSec}s before watching the next ad.`,
    });
  }

  harvestUserTokens(user);
  adStats.count += 1;
  adStats.lastWatchedAt = now;
  user.power = (user.power || 100) + REWARD_POWER;

  saveDb(user);
  await syncUserImmediatelyToSupabase(user);

  addAuditLog(
    'WATCH_AD_REWARD',
    `User ${telegramId} completed daily ad (${adStats.count}/${MAX_DAILY}) and earned +${REWARD_POWER} Power`,
    String(telegramId)
  );

  res.json({
    success: true,
    count: adStats.count,
    maxDaily: MAX_DAILY,
    remaining: Math.max(0, MAX_DAILY - adStats.count),
    rewardPower: REWARD_POWER,
    newPower: user.power,
    lastWatchedAt: now,
    cooldownRemaining: 7,
    message: `+${REWARD_POWER} Power awarded! (${adStats.count}/${MAX_DAILY} today)`,
  });
  });
});

// ==========================================
// 12.4 Daily Telegram Story Bounty Campaign
// ==========================================
const DAILY_STORY_TEMPLATES = [
  {
    id: 'story_flash_deal',
    title: '🎁 Deposit $15 ➔ Get +$5 Free',
    tag: '⚡ FLASH DEAL',
    tagColor: 'from-amber-500 to-orange-500',
    imageUrl: 'https://tesla-mining.pages.dev/assets/stories/tesla_story_flash_deal.webp',
    fallbackImageUrl: 'https://tesla-mining.pages.dev/assets/stories/tesla_story_flash_deal.jpg',
    caption: '🎁 Deposit $15 get +$5.00 USDT Bonus! 💰\n👉 Tap @teslaFarmbot to open bot',
    stickerText: '⚡ Open Bot (Claim $5) ➔',
  },
  {
    id: 'story_superminer',
    title: '🤖 Tesla AI Superminer',
    tag: '🔥 10% DAILY',
    tagColor: 'from-cyan-500 to-blue-500',
    imageUrl: 'https://tesla-mining.pages.dev/assets/stories/tesla_story_superminer.webp',
    fallbackImageUrl: 'https://tesla-mining.pages.dev/assets/stories/tesla_story_superminer.jpg',
    caption: '🚀 10% Daily Crypto on Tesla AI Rig! ⚡\n👉 Tap @teslaFarmbot to open bot',
    stickerText: '🚀 Open Bot (Start Free) ⚡',
  },
  {
    id: 'story_payout_vault',
    title: '💸 Instant On-Chain Payouts',
    tag: '✅ VERIFIED PROOF',
    tagColor: 'from-emerald-500 to-teal-500',
    imageUrl: 'https://tesla-mining.pages.dev/assets/stories/tesla_story_payout_vault.webp',
    fallbackImageUrl: 'https://tesla-mining.pages.dev/assets/stories/tesla_story_payout_vault.jpg',
    caption: '💸 Instant Crypto Payouts from $0.10! 🛡️\n👉 Tap @teslaFarmbot to open bot',
    stickerText: '💸 Open Bot (Withdraw) ➔',
  },
];

// Get templates & active campaign settings
app.get('/api/story/templates', (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
  const storySettings = db.settings?.dailyStory || {
    enabled: true,
    rewardUsd: 0.03,
    durationHours: 24,
  };
  res.json({
    success: true,
    settings: storySettings,
    templates: DAILY_STORY_TEMPLATES,
  });
});

// Get user's live story status and countdown timer
app.get('/api/story/status/:telegramId', async (req, res) => {
  const { telegramId } = req.params;
  if (!telegramId) return res.status(400).json({ success: false, error: 'telegramId is required' });

  const user = await ensureUser(telegramId);
  const story = getDailyStoryStats(user);
  const now = Date.now();
  const timeRemainingMs = story.status === 'PENDING' ? Math.max(0, Number(story.claimableAt || 0) - now) : 0;

  res.json({
    success: true,
    story: {
      ...story,
      timeRemainingMs,
      timeRemainingSeconds: Math.ceil(timeRemainingMs / 1000),
    },
    rewardUsd: db.settings?.dailyStory?.rewardUsd || 0.03,
    enabled: db.settings?.dailyStory?.enabled !== false,
  });
});

// Start the 24-hour verification timer when user posts story
app.post('/api/story/start', async (req, res) => {
  const { telegramId, templateId } = req.body;
  if (!telegramId) return res.status(400).json({ success: false, error: 'telegramId is required' });

  if (isUserBanned(telegramId)) {
    return res.status(403).json({ success: false, error: 'User is banned' });
  }

  const user = await ensureUser(telegramId);
  const story = getDailyStoryStats(user);
  const now = Date.now();

  // If already pending and timer is still running
  if (story.status === 'PENDING' && Number(story.claimableAt) > now) {
    const remainingMs = Number(story.claimableAt) - now;
    return res.status(400).json({
      success: false,
      error: '24-hour verification timer is already running!',
      story: {
        ...story,
        timeRemainingMs: remainingMs,
        timeRemainingSeconds: Math.ceil(remainingMs / 1000),
      },
    });
  }

  // If already claimable, tell them to claim first
  if (story.status === 'CLAIMABLE') {
    return res.status(400).json({
      success: false,
      error: 'You have an unclaimed reward! Tap Claim $0.03 USDT first.',
      story,
    });
  }

  const DURATION_MS = (db.settings?.dailyStory?.durationHours || 24) * 60 * 60 * 1000;
  story.status = 'PENDING';
  story.startedAt = now;
  story.claimableAt = now + DURATION_MS;
  story.selectedTemplateId = templateId || 'story_flash_deal';

  saveDb(user);
  await syncUserImmediatelyToSupabase(user);

  addAuditLog(
    'STORY_TIMER_STARTED',
    `User ${telegramId} posted Telegram Story (${templateId || 'story_flash_deal'}) and initiated 24h verification timer`,
    String(telegramId)
  );

  res.json({
    success: true,
    message: '24-hour verification timer started! Return tomorrow to claim your $0.03 USDT.',
    story: {
      ...story,
      timeRemainingMs: DURATION_MS,
      timeRemainingSeconds: Math.ceil(DURATION_MS / 1000),
    },
  });
});

// Claim the $0.03 USDT reward once the 24 hours have elapsed
app.post('/api/story/claim', async (req, res) => {
  const { telegramId } = req.body;
  if (!telegramId) return res.status(400).json({ success: false, error: 'telegramId is required' });

  if (isUserBanned(telegramId)) {
    return res.status(403).json({ success: false, error: 'User is banned' });
  }

  return withUserLock(telegramId, async () => {
  const user = await ensureUser(telegramId);
  const story = getDailyStoryStats(user);
  const now = Date.now();

  // Verify eligibility: must have an active started timer that has completed
  if ((!story.claimableAt || story.claimableAt <= 0 || story.claimableAt > now) && story.status !== 'CLAIMABLE') {
    const remainingMs = Math.max(0, (story.claimableAt || 0) - now);
    const hours = Math.floor(remainingMs / (1000 * 60 * 60));
    const minutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
    return res.status(400).json({
      success: false,
      error: story.claimableAt > 0
        ? `Story verification in progress. Claim unlocks in ${hours}h ${minutes}m.`
        : 'Please post a story and start the 24-hour verification timer first.',
      story,
    });
  }

  const rewardUsd = Number(db.settings?.dailyStory?.rewardUsd || 0.03);

  // Credit directly to available USD balance (withdrawable)
  user.usdBalance = Math.max(0, Number((Number(user.usdBalance || 0) + rewardUsd).toFixed(4)));

  // Update story state
  story.status = 'IDLE';
  story.startedAt = 0;
  story.claimableAt = 0;
  story.lastClaimedAt = now;
  story.totalClaimedCount = (story.totalClaimedCount || 0) + 1;
  story.totalEarnedUsd = Number(((story.totalEarnedUsd || 0) + rewardUsd).toFixed(4));

  // Immutable transaction log in Supabase
  const txId = `tx_story_${telegramId}_${now}`;
  if (isSupabaseConfigured()) {
    try {
      await supabase.from('transactions').upsert([{
        id: txId,
        telegram_id: String(telegramId),
        type: 'DAILY_STORY_CLAIM',
        amount_usd: rewardUsd,
        usd_gained: rewardUsd,
        power_gained: 0,
        tokens_sold: 0,
        bonus_power: 0,
        created_at: now
      }], { onConflict: 'id' });
    } catch (e) {
      console.warn('[Daily Story] Supabase tx sync:', e.message);
    }
  }

  saveDb(user);
  await syncUserImmediatelyToSupabase(user);

  addAuditLog(
    'STORY_REWARD_CLAIMED',
    `User ${telegramId} completed 24h story verification and claimed $${rewardUsd.toFixed(2)} USDT (Total claimed: ${story.totalClaimedCount})`,
    String(telegramId)
  );

  res.json({
    success: true,
    rewardUsd,
    newBalance: user.usdBalance,
    message: `🎉 Success! +$${rewardUsd.toFixed(2)} USDT credited to your balance!`,
    story,
  });
  });
});

// Admin endpoint: update story campaign settings
app.post('/api/admin/story-settings', requireAdminAuth, (req, res) => {
  const { enabled, rewardUsd, durationHours } = req.body;
  if (!db.settings) db.settings = {};
  if (!db.settings.dailyStory) {
    db.settings.dailyStory = {
      enabled: true,
      rewardUsd: 0.03,
      durationHours: 24,
    };
  }

  if (typeof enabled === 'boolean') db.settings.dailyStory.enabled = enabled;
  if (typeof rewardUsd === 'number' && rewardUsd > 0) db.settings.dailyStory.rewardUsd = rewardUsd;
  if (typeof durationHours === 'number' && durationHours > 0) db.settings.dailyStory.durationHours = durationHours;

  saveDb();
  addAuditLog('STORY_SETTINGS_UPDATE', `Updated daily story settings: enabled=${db.settings.dailyStory.enabled}, reward=$${db.settings.dailyStory.rewardUsd}`, 'SuperAdmin');

  res.json({
    success: true,
    settings: db.settings.dailyStory,
  });
});

// Function to verify incoming TON / GRAM transaction from Toncenter API (strict: requires txHash or unique memo, cross-checks deposits & tasks)
async function verifyTonPayment(walletAddress, expectedAmountGram, memoOrHash) {
  const cleanRef = String(memoOrHash || '').trim();
  if (!cleanRef || cleanRef.length < 4) {
    return { verified: false, reason: 'A valid transaction hash (TXID) or unique payment memo is required to verify payment.' };
  }

  try {
    const res = await fetch(`https://toncenter.com/api/v2/getTransactions?address=${encodeURIComponent(walletAddress)}&limit=40`, {
      headers: { 'Accept': 'application/json' },
    });
    if (!res.ok) return { verified: false, reason: 'Could not connect to TON blockchain indexer' };
    const data = await res.json();
    if (!data.ok || !Array.isArray(data.result)) return { verified: false, reason: 'Invalid TON node response' };

    const nowSec = Math.floor(Date.now() / 1000);
    for (const tx of data.result) {
      const inMsg = tx.in_msg;
      if (!inMsg || inMsg.bounced) continue;
      const canonicalHash = tx.transaction_id?.hash;
      const inMsgHash = inMsg.hash;
      if (!canonicalHash) continue;

      // Reject transactions older than 6 hours
      const txUtime = Number(tx.utime || 0);
      if (txUtime && (nowSec - txUtime) > 6 * 3600) continue;

      const nanoTons = parseFloat(inMsg.value || 0);
      const tonAmount = nanoTons / 1e9;
      if (tonAmount < (expectedAmountGram * 0.98)) continue;

      let comment = '';
      if (inMsg.message) comment = inMsg.message.trim();
      else if (inMsg.decoded_body?.text) comment = inMsg.decoded_body.text.trim();

      const hashMatched =
        canonicalHash.toLowerCase() === cleanRef.toLowerCase() ||
        (inMsgHash && inMsgHash.toLowerCase() === cleanRef.toLowerCase());
      const memoMatched = Boolean(comment && comment.toLowerCase() === cleanRef.toLowerCase());

      if (!hashMatched && !memoMatched) continue;

      // Strict cross-check across deposits, promoter tasks, and Supabase (both hashes!)
      const alreadyUsed = await isTxHashAlreadyUsed([canonicalHash, inMsgHash].filter(Boolean));
      if (alreadyUsed) {
        return { verified: false, reason: 'This TON transaction has already been used for a deposit or another campaign.' };
      }

      return { verified: true, txHash: canonicalHash, tonAmount };
    }
    return { verified: false, reason: 'No matching unused TON transaction found for this TXID/memo yet.' };
  } catch (err) {
    return { verified: false, reason: err.message };
  }
}

const _promotePaymentLocks = new Set();

// 12.2 Promote Community Task (min 1,000 members = 3 GRAM ratio, strict on-chain TON verification, queued for Admin approval)
app.post('/api/tasks/promote', async (req, res) => {
  let acquiredPromoteLock = null;
  try {
    const { telegramId, title, link, members, txHash, memo } = req.body;
    if (!telegramId || !/^\d{5,15}$/.test(String(telegramId).trim())) {
      return res.status(400).json({ success: false, error: 'Valid telegramId is required' });
    }
    if (isUserBanned(telegramId)) {
      return res.status(403).json({ success: false, error: 'Account suspended.' });
    }
    if (!link || (!link.includes('t.me/') && !link.startsWith('@'))) {
      return res.status(400).json({ success: false, error: 'Valid Telegram link (t.me/) is required' });
    }
    if (isBannedTask({ title, link })) {
      return res.status(403).json({ success: false, error: 'This channel or task is permanently banned.' });
    }

    const lockKey = String(txHash || memo || '').trim().toLowerCase();
    if (!lockKey) {
      return res.status(400).json({ success: false, error: 'Transaction hash (TXID) or payment memo is required.' });
    }
    if (_promotePaymentLocks.has(lockKey)) {
      return res.status(429).json({ success: false, error: 'Payment verification already in progress.' });
    }
    _promotePaymentLocks.add(lockKey);
    acquiredPromoteLock = lockKey;

    const targetMembers = Math.max(1000, parseInt(members) || 1000);
    // Dynamic price: 1,000 members = 3 GRAM (0.003 GRAM per member)
    const requiredGram = Number(((targetMembers / 1000) * 3).toFixed(2));
    const receiverWallet = AILAB_MATH.MASTER_WALLETS.TON;

    // Strict on-chain verification (no test bypass, requires TXID or exact memo, cross-checks deposits & tasks)
    const verification = await verifyTonPayment(receiverWallet, requiredGram, txHash || memo);
    if (!verification.verified) {
      return res.status(402).json({
        success: false,
        error: `Payment not detected on TON blockchain yet. Please send ${requiredGram} GRAM via Tonkeeper to wallet ${receiverWallet.slice(0, 10)}... and wait 10 seconds for blockchain confirmation.`,
        details: verification.reason,
      });
    }

    const confirmedTx = verification.txHash;
    if (!confirmedTx || await isTxHashAlreadyUsed([confirmedTx])) {
      return res.status(409).json({ success: false, error: 'This TON transaction has already been used.' });
    }
    const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';

    const newTask = {
      id: `task_promoted_${Date.now()}`,
      category: 'promoter',
      title: title?.trim() || 'Join Community Channel',
      rewardPower: 1000,
      icon: 'megaphone',
      link: link.trim().startsWith('http') ? link.trim() : `https://t.me/${link.trim().replace('@', '')}`,
      targetMembers,
      maxClicks: targetMembers,
      priceGram: requiredGram,
      network: 'TON_GRAM',
      promotedBy: String(telegramId || 'user'),
      createdAt: Date.now(),
      active: false,
      pendingApproval: true,
      status: 'PENDING_ADMIN_APPROVAL',
      txHash: confirmedTx,
    };

    if (!db.tasks) db.tasks = [];
    db.tasks.unshift(newTask);
    saveDb();
    syncTaskToSupabase(newTask);
    addAuditLog('TASK_PROMOTE', `User ${telegramId} paid ${requiredGram} GRAM for task: ${newTask.title} (${targetMembers} members, pending approval) [TX: ${confirmedTx}]`, String(telegramId || 'User'));

    const promoterUser = await ensureUser(String(telegramId || 'guest'));
    sendAdminDepositNotification({
      telegramId: promoterUser.telegramId,
      fullName: promoterUser.fullName,
      username: promoterUser.username,
      amountUsd: requiredGram,
      cryptoAmount: requiredGram,
      cryptoSymbol: 'GRAM',
      powerGained: 0,
      newPower: promoterUser.power,
      newUsdBalance: promoterUser.usdBalance,
      totalDepositedUsd: promoterUser.totalDepositedUsd,
      txHash: confirmedTx,
      networkId: 'TON_GRAM_PROMOTER',
      creditedItem: `Promoter Task Submission: ${newTask.title} (${targetMembers} members) — Pending Admin Approval`,
      clientIp,
      userAgent,
      note: `Link: ${newTask.link} | Memo: ${memo || 'none'}`,
    }).catch(() => {});

    res.json({ success: true, task: newTask, message: 'Payment confirmed on TON blockchain! Your promotion is queued for Admin approval.' });
  } catch (e) {
    console.error('Error promoting task:', e);
    res.status(500).json({ success: false, error: 'Failed to process promotion' });
  } finally {
    if (acquiredPromoteLock) _promotePaymentLocks.delete(acquiredPromoteLock);
  }
});

// 13. Referrals
const referralTreeCache = new Map();

app.get('/api/referrals/:telegramId', async (req, res) => {
  const { telegramId } = req.params;
  const user = await ensureUser(telegramId);
  if (!db.referrals) db.referrals = [];

  const myId = String(telegramId).trim();
  const myRefCode = String(user.referralCode || '').trim();
  const cleanId = String(user.telegramId || telegramId || '').replace(/^ref_/, '');

  // Return 20s cached referral tree for ultra-fast repeated tab switches
  const cachedEntry = referralTreeCache.get(myId);
  if (cachedEntry && (Date.now() - cachedEntry.ts) < 20000) {
    res.setHeader('Cache-Control', 'private, max-age=20');
    return res.json(cachedEntry.data);
  }

  // Helper to map a Supabase/in-memory user row into a referral item
  const mapRow = (u, lvl, referrerId, existingCommMap) => {
    const uId = String(u.telegram_id || u.telegramId || '');
    const uPower = Number(u.power) || 100;
    const uDep = Number(u.total_deposited_usd ?? u.totalDepositedUsd) || 0;
    const isVerified = Boolean(u.claimedChannelBonus || uPower > 100 || uDep > 0 || u.hasStartedBot || u.is_agent_active || u.isAgentActive);
    const commTokens = existingCommMap.get(`${referrerId}_${uId}`) ?? 0;
    return {
      id: `ref_l${lvl}_${uId}`,
      referrerId,
      referredId: uId,
      name: u.full_name || u.fullName || u.username || `Miner #${uId.slice(-4)}`,
      level: lvl,
      verified: isVerified,
      isPaid: uDep > 0,
      depositUsd: uDep,
      power: uPower,
      commissionEarnedTokens: commTokens,
      joinedAt: Number(u.created_at || u.createdAt) || Date.now(),
    };
  };

  // Index existing commission records from db.referrals
  const existingCommMap = new Map();
  const memRefsByReferrer = new Map();
  for (const r of db.referrals) {
    const rId = String(r.referrerId);
    const refId = String(r.referredId);
    if (!memRefsByReferrer.has(rId)) memRefsByReferrer.set(rId, []);
    memRefsByReferrer.get(rId).push(r);
    const comm = r.commissionEarnedTokens ?? Math.floor((r.commissionEarnedUsd || 0) * 10000);
    if (comm > 0) existingCommMap.set(`${rId}_${refId}`, comm);
  }

  const l1Map = new Map();
  const l2Map = new Map();
  const l3Map = new Map();

  // 1. Fetch ALL Level 1 referrals directly from Supabase (bypassing RAM cache limit)
  if (isSupabaseConfigured()) {
    try {
      const filterStr = (myRefCode && myRefCode !== myId)
        ? `referred_by.eq.${myId},referred_by.eq.${myRefCode}`
        : `referred_by.eq.${myId}`;
      let from = 0;
      const pageSize = 1000;
      while (true) {
        const { data: l1Rows, error } = await supabase
          .from('users')
          .select('telegram_id, username, full_name, power, total_deposited_usd, is_agent_active, agent_started_at, last_harvest_at, created_at, referred_by')
          .or(filterStr)
          .range(from, from + pageSize - 1);
        if (error || !l1Rows || l1Rows.length === 0) break;
        for (const r of l1Rows) {
          const uId = String(r.telegram_id);
          if (uId && uId !== myId && !l1Map.has(uId)) {
            l1Map.set(uId, mapRow(r, 1, myId, existingCommMap));
          }
        }
        if (l1Rows.length < pageSize) break;
        from += pageSize;
      }

      // 2. Fetch Level 2 referrals in parallel chunks of 100 L1 IDs
      const l1Ids = Array.from(l1Map.keys());
      if (l1Ids.length > 0) {
        const l2Chunks = [];
        for (let i = 0; i < l1Ids.length; i += 100) {
          l2Chunks.push(l1Ids.slice(i, i + 100));
        }
        const l2Results = await Promise.all(
          l2Chunks.map(chunk =>
            supabase
              .from('users')
              .select('telegram_id, username, full_name, power, total_deposited_usd, is_agent_active, created_at, referred_by')
              .in('referred_by', chunk)
              .limit(1000)
          )
        );
        for (const { data: l2Rows } of l2Results) {
          if (!Array.isArray(l2Rows)) continue;
          for (const r of l2Rows) {
            const uId = String(r.telegram_id);
            if (uId && uId !== myId && !l1Map.has(uId) && !l2Map.has(uId)) {
              l2Map.set(uId, mapRow(r, 2, String(r.referred_by), existingCommMap));
            }
          }
        }
      }

      // 3. Fetch Level 3 referrals in parallel chunks (up to first 500 L2 IDs for speed)
      const l2Ids = Array.from(l2Map.keys()).slice(0, 500);
      if (l2Ids.length > 0) {
        const l3Chunks = [];
        for (let i = 0; i < l2Ids.length; i += 100) {
          l3Chunks.push(l2Ids.slice(i, i + 100));
        }
        const l3Results = await Promise.all(
          l3Chunks.map(chunk =>
            supabase
              .from('users')
              .select('telegram_id, username, full_name, power, total_deposited_usd, is_agent_active, created_at, referred_by')
              .in('referred_by', chunk)
              .limit(1000)
          )
        );
        for (const { data: l3Rows } of l3Results) {
          if (!Array.isArray(l3Rows)) continue;
          for (const r of l3Rows) {
            const uId = String(r.telegram_id);
            if (uId && uId !== myId && !l1Map.has(uId) && !l2Map.has(uId) && !l3Map.has(uId)) {
              l3Map.set(uId, mapRow(r, 3, String(r.referred_by), existingCommMap));
            }
          }
        }
      }
    } catch (sbErr) {
      console.warn('[Referrals Supabase Query Warning]:', sbErr.message);
    }
  }

  // Merge any in-memory db.users or db.referrals not yet synced to Supabase
  for (const u of Object.values(db.users || {})) {
    const refBy = String(u.referredBy || '').trim();
    const uId = String(u.telegramId || '').trim();
    if (!refBy || !uId || uId === myId) continue;
    if ((refBy === myId || (myRefCode && refBy === myRefCode)) && !l1Map.has(uId)) {
      l1Map.set(uId, mapRow(u, 1, myId, existingCommMap));
    }
  }
  for (const r of (memRefsByReferrer.get(myId) || [])) {
    const refId = String(r.referredId);
    if (refId !== myId && !l1Map.has(refId)) {
      const u = db.users[refId];
      l1Map.set(refId, {
        ...r,
        level: 1,
        name: (u && (u.fullName || u.username)) || r.name || `Miner #${refId.slice(-4)}`,
        verified: Boolean(r.verified || (u && (u.claimedChannelBonus || u.power > 100 || (u.totalDepositedUsd || 0) > 0))),
        isPaid: Boolean(u && (u.totalDepositedUsd || 0) > 0),
        depositUsd: u ? (u.totalDepositedUsd || 0) : 0,
        power: u ? (u.power || 100) : 100,
        commissionEarnedTokens: r.commissionEarnedTokens ?? Math.floor((r.commissionEarnedUsd || 0) * 10000),
      });
    }
  }

  const level1 = Array.from(l1Map.values());
  const level2 = Array.from(l2Map.values());
  const level3 = Array.from(l3Map.values());
  const allRefs = [...level1, ...level2, ...level3];
  const totalCommissionTokens = allRefs.reduce((acc, r) => acc + (r.commissionEarnedTokens || 0), 0);
  const totalCommissionUsd = totalCommissionTokens * AILAB_MATH.USD_PER_TOKEN;

  // Qualified direct referrals count from full L1 list
  const qualifiedDirectCount = level1.filter(r => r.verified).length;

  const sortLatest10 = (arr) => arr
    .slice()
    .sort((a, b) => (Number(b.joinedAt) || 0) - (Number(a.joinedAt) || 0))
    .slice(0, 10);

  const responsePayload = {
    referralLink: `https://t.me/teslaFarmbot?start=${cleanId}`,
    totalReferrals: allRefs.length,
    directReferrals: level1.length,
    qualifiedDirectReferrals: qualifiedDirectCount,
    verifiedReferrals: allRefs.filter(r => r.verified).length,
    paidReferrals: allRefs.filter(r => r.isPaid).length,
    totalCommissionTokens,
    totalCommissionUsd,
    levelCounts: {
      1: level1.length,
      2: level2.length,
      3: level3.length,
    },
    levels: {
      1: sortLatest10(level1),
      2: sortLatest10(level2),
      3: sortLatest10(level3),
    },
  };

  referralTreeCache.set(myId, { ts: Date.now(), data: responsePayload });
  res.json(responsePayload);
});

// ============================================================================
// 13.5 DOPAMINE REFERRAL CRATE CAMPAIGN (1 REF = 1 BOX, MODEST POWER REWARDS)
// ============================================================================

// Fixed campaign epoch so Render restarts/redeploys never reset user referral progress
const REF_CRATES_CAMPAIGN_EPOCH = 1795770000000;

// Base Crate Tiers Configuration (Modest, progressive Power-only rewards matching UI 1:1)
const BASE_CRATE_TIERS = [
  {
    tierId: 1,
    tierName: 'Starter Core',
    requiredReferrals: 1,
    badge: '1 INVITE',
    icon: '📦',
    guaranteedDrop: '100 - 500 Power',
    minPower: 100,
    maxPower: 500,
    teaserDrop: '⚡ 100 - 500 Power',
    rarityLabel: 'STARTER',
    accentColor: '#06b6d4',
    borderColor: 'border-cyan-400',
    glowColor: 'rgba(6, 182, 212, 0.5)',
  },
  {
    tierId: 2,
    tierName: 'Cyber Matrix',
    requiredReferrals: 6,
    badge: '6 INVITES',
    icon: '⚡',
    guaranteedDrop: '250 - 750 Power',
    minPower: 250,
    maxPower: 750,
    teaserDrop: '⚡ 250 - 750 Power',
    rarityLabel: 'CYBER',
    accentColor: '#8b5cf6',
    borderColor: 'border-purple-400',
    glowColor: 'rgba(139, 92, 246, 0.5)',
  },
  {
    tierId: 3,
    tierName: 'Golden Reactor',
    requiredReferrals: 15,
    badge: '15 INVITES',
    icon: '🥇',
    guaranteedDrop: '500 - 1,250 Power',
    minPower: 500,
    maxPower: 1250,
    teaserDrop: '⚡ 500 - 1,250 Power',
    rarityLabel: 'RARE',
    accentColor: '#f59e0b',
    borderColor: 'border-amber-400',
    glowColor: 'rgba(245, 158, 11, 0.55)',
  },
  {
    tierId: 4,
    tierName: 'Titan Overclock',
    requiredReferrals: 35,
    badge: '35 INVITES',
    icon: '💎',
    guaranteedDrop: '750 - 2,000 Power',
    minPower: 750,
    maxPower: 2000,
    teaserDrop: '⚡ 750 - 2,000 Power',
    rarityLabel: 'EPIC',
    accentColor: '#3b82f6',
    borderColor: 'border-blue-400',
    glowColor: 'rgba(59, 130, 246, 0.55)',
  },
  {
    tierId: 5,
    tierName: 'Sovereign Vault',
    requiredReferrals: 75,
    badge: '75 INVITES',
    icon: '👑',
    guaranteedDrop: '1,500 - 3,500 Power',
    minPower: 1500,
    maxPower: 3500,
    teaserDrop: '⚡ 1,500 - 3,500 Power',
    rarityLabel: 'LEGENDARY',
    accentColor: '#ec4899',
    borderColor: 'border-pink-400',
    glowColor: 'rgba(236, 72, 153, 0.6)',
  },
  {
    tierId: 6,
    tierName: 'Apex God',
    requiredReferrals: 150,
    badge: '150 INVITES',
    icon: '🔥',
    guaranteedDrop: '2,500 - 5,000 Power',
    minPower: 2500,
    maxPower: 5000,
    teaserDrop: '👑 2,500 - 5,000 Power',
    rarityLabel: 'APEX GOD',
    accentColor: '#ef4444',
    borderColor: 'border-rose-400',
    glowColor: 'rgba(239, 68, 68, 0.7)',
  },
];

// Helper to count only fresh referrals created after fixed campaign epoch
function getFreshReferralsCount(telegramId) {
  const epoch = REF_CRATES_CAMPAIGN_EPOCH;
  const myId = String(telegramId).trim();
  const countedReferredIds = new Set();

  for (const r of (db.referrals || [])) {
    if (String(r.referrerId) === myId && String(r.referredId) !== myId) {
      const u = db.users[String(r.referredId)];
      const joinTime = r.joinedAt || (u && u.createdAt) || 0;
      if (joinTime >= epoch) {
        countedReferredIds.add(String(r.referredId));
      }
    }
  }

  // Also verify direct links in users table
  for (const u of Object.values(db.users || {})) {
    const refBy = String(u.referredBy || '').trim();
    const uId = String(u.telegramId || '').trim();
    if (refBy === myId && uId !== myId) {
      if ((u.createdAt || 0) >= epoch) {
        countedReferredIds.add(uId);
      }
    }
  }

  return countedReferredIds.size;
}

// Helper to fetch claimed tier IDs from both in-memory DB and Supabase transactions
async function getClaimedCrateTierIds(telegramId) {
  const tid = String(telegramId).trim();
  const claimedSet = new Set(
    (db.referralCrateClaims || [])
      .filter(c => String(c.telegramId) === tid)
      .map(c => Number(c.tierId))
  );

  if (isSupabaseConfigured()) {
    try {
      const { data } = await supabase
        .from('transactions')
        .select('id')
        .eq('telegram_id', tid)
        .like('id', `crate_claim_${tid}_tier_%`);
      if (Array.isArray(data)) {
        for (const row of data) {
          const match = String(row.id || '').match(/_tier_(\d+)$/);
          if (match) claimedSet.add(Number(match[1]));
        }
      }
    } catch (e) {
      console.warn('[Crates] Failed to load crate claims from Supabase:', e.message);
    }
  }

  return Array.from(claimedSet);
}

// 13.5a GET /api/referral-crates/:telegramId — Roadmap status & claimed crates
app.get('/api/referral-crates/:telegramId', async (req, res) => {
  const { telegramId } = req.params;
  await ensureUser(telegramId);
  if (!db.referralCrateClaims) db.referralCrateClaims = [];

  const freshReferrals = getFreshReferralsCount(telegramId);
  const claimedTierIds = await getClaimedCrateTierIds(telegramId);

  let nextTier = null;
  let remainingForNext = 0;

  const tiersWithStatus = BASE_CRATE_TIERS.map(tier => {
    const isUnlocked = freshReferrals >= tier.requiredReferrals;
    const isClaimed = claimedTierIds.includes(tier.tierId);
    const canClaim = isUnlocked && !isClaimed;

    if (!isUnlocked && !nextTier) {
      nextTier = tier;
      remainingForNext = tier.requiredReferrals - freshReferrals;
    }

    return {
      ...tier,
      isUnlocked,
      isClaimed,
      canClaim,
      progress: freshReferrals,
    };
  });

  // Infinite Tier support (Every +50 beyond 150)
  const infiniteLoopCount = Math.floor(Math.max(0, freshReferrals - 150) / 50);
  const infiniteNextTarget = 150 + ((infiniteLoopCount + 1) * 50);

  // Live Recent Ticker Drops: Strictly Hash Power matching crate UI
  const recentGlobalWins = [
    { username: '@ton_miner', tierName: 'Starter Core', reward: '⚡ +100 Power', timeAgo: 'Just now' },
    { username: '@alex_crypto', tierName: 'Cyber Matrix', reward: '⚡ +250 Power', timeAgo: '2m ago' },
    { username: '@whale_88', tierName: 'Apex God', reward: '🔥 +5,000 Power', timeAgo: '5m ago' },
    { username: '@smm_king', tierName: 'Starter Core', reward: '⚡ +250 Power', timeAgo: '8m ago' },
    { username: '@tesla_fan', tierName: 'Golden Reactor', reward: '⚡ +500 Power', timeAgo: '11m ago' },
    { username: '@decentral_ai', tierName: 'Cyber Matrix', reward: '⚡ +500 Power', timeAgo: '14m ago' },
    { username: '@super_miner', tierName: 'Titan Overclock', reward: '⚡ +750 Power', timeAgo: '17m ago' },
    { username: '@hash_beast', tierName: 'Sovereign Vault', reward: '⚡ +1,500 Power', timeAgo: '21m ago' },
  ];

  res.json({
    campaignStart: REF_CRATES_CAMPAIGN_EPOCH,
    freshReferrals,
    claimedTierIds,
    tiers: tiersWithStatus,
    nextTier,
    remainingForNext,
    infiniteLoop: {
      countClaimable: infiniteLoopCount,
      nextTarget: infiniteNextTarget,
      remaining: Math.max(0, infiniteNextTarget - freshReferrals),
    },
    recentGlobalWins,
  });
});

// 13.5b POST /api/referral-crates/open — Unbox Crate (locked against parallel double-open)
app.post('/api/referral-crates/open', async (req, res) => {
  const { telegramId, tierId } = req.body;
  if (!telegramId || !tierId) {
    return res.status(400).json({ error: 'telegramId and tierId are required' });
  }
  if (isUserBanned(telegramId)) {
    return res.status(403).json({ error: 'Account suspended.' });
  }

  return withUserLock(telegramId, async () => {
  const user = await ensureUser(telegramId);
  if (!db.referralCrateClaims) db.referralCrateClaims = [];

  const targetTier = BASE_CRATE_TIERS.find(t => t.tierId === Number(tierId));
  if (!targetTier) {
    return res.status(400).json({ error: 'Invalid crate tier ID' });
  }

  const freshReferrals = getFreshReferralsCount(telegramId);
  if (freshReferrals < targetTier.requiredReferrals) {
    return res.status(403).json({
      error: `Locked! Requires ${targetTier.requiredReferrals} invites. You have ${freshReferrals}.`,
    });
  }

  const claimedTierIds = await getClaimedCrateTierIds(telegramId);
  if (claimedTierIds.includes(Number(tierId))) {
    return res.status(400).json({ error: `${targetTier.tierName} crate has already been claimed!` });
  }

  // Roll drop table: Strictly Hash Power within the exact UI range, weighted toward lower/modest rewards
  const r = Math.random() * 100;
  let reward = {
    tierId: targetTier.tierId,
    tierName: targetTier.tierName,
    rarityLabel: targetTier.rarityLabel,
    rarityColor: targetTier.accentColor,
    rewardPower: targetTier.minPower,
    rewardUsdt: 0,
    rewardGram: 0,
    summaryText: `⚡ +${targetTier.minPower.toLocaleString()} Power`,
  };

  switch (Number(tierId)) {
    case 1: // Starter Core: 100 - 500 Power
      if (r < 75.0) {
        reward.rarityLabel = 'STARTER DROP';
        reward.rarityColor = '#06b6d4';
        reward.rewardPower = 100;
      } else if (r < 95.0) {
        reward.rarityLabel = 'BOOST DROP';
        reward.rarityColor = '#38bdf8';
        reward.rewardPower = 250;
      } else {
        reward.rarityLabel = 'MAX STARTER';
        reward.rarityColor = '#22d3ee';
        reward.rewardPower = 500;
      }
      break;

    case 2: // Cyber Matrix: 250 - 750 Power
      if (r < 75.0) {
        reward.rarityLabel = 'CYBER DROP';
        reward.rarityColor = '#8b5cf6';
        reward.rewardPower = 250;
      } else if (r < 95.0) {
        reward.rarityLabel = 'CYBER BOOST';
        reward.rarityColor = '#a855f7';
        reward.rewardPower = 500;
      } else {
        reward.rarityLabel = 'MAX CYBER';
        reward.rarityColor = '#c084fc';
        reward.rewardPower = 750;
      }
      break;

    case 3: // Golden Reactor: 500 - 1,250 Power
      if (r < 75.0) {
        reward.rarityLabel = 'REACTOR DROP';
        reward.rarityColor = '#f59e0b';
        reward.rewardPower = 500;
      } else if (r < 95.0) {
        reward.rarityLabel = 'GOLDEN BOOST';
        reward.rarityColor = '#fbbf24';
        reward.rewardPower = 750;
      } else {
        reward.rarityLabel = 'MAX REACTOR';
        reward.rarityColor = '#fcd34d';
        reward.rewardPower = 1250;
      }
      break;

    case 4: // Titan Overclock: 750 - 2,000 Power
      if (r < 75.0) {
        reward.rarityLabel = 'TITAN DROP';
        reward.rarityColor = '#3b82f6';
        reward.rewardPower = 750;
      } else if (r < 95.0) {
        reward.rarityLabel = 'OVERCLOCK';
        reward.rarityColor = '#60a5fa';
        reward.rewardPower = 1250;
      } else {
        reward.rarityLabel = 'MAX TITAN';
        reward.rarityColor = '#93c5fd';
        reward.rewardPower = 2000;
      }
      break;

    case 5: // Sovereign Vault: 1,500 - 3,500 Power
      if (r < 75.0) {
        reward.rarityLabel = 'VAULT DROP';
        reward.rarityColor = '#ec4899';
        reward.rewardPower = 1500;
      } else if (r < 95.0) {
        reward.rarityLabel = 'ROYAL BOOST';
        reward.rarityColor = '#f472b6';
        reward.rewardPower = 2500;
      } else {
        reward.rarityLabel = 'MAX VAULT';
        reward.rarityColor = '#f9a8d4';
        reward.rewardPower = 3500;
      }
      break;

    case 6: // Apex God: 2,500 - 5,000 Power
      if (r < 75.0) {
        reward.rarityLabel = 'APEX DROP';
        reward.rarityColor = '#ef4444';
        reward.rewardPower = 2500;
      } else if (r < 95.0) {
        reward.rarityLabel = 'APEX OVERDRIVE';
        reward.rarityColor = '#f87171';
        reward.rewardPower = 3500;
      } else {
        reward.rarityLabel = '🔥 APEX MAX';
        reward.rarityColor = '#fca5a5';
        reward.rewardPower = 5000;
      }
      break;
  }

  reward.summaryText = `⚡ +${reward.rewardPower.toLocaleString()} Power`;

  // Credit Power reward to user
  user.power = (user.power || 100) + reward.rewardPower;

  // Record claim in memory & persist to Supabase transactions so restarts never wipe it
  const claimId = `crate_claim_${String(telegramId).trim()}_tier_${Number(tierId)}`;
  const nowTs = Date.now();
  const claimRecord = {
    id: claimId,
    telegramId: String(telegramId),
    tierId: Number(tierId),
    tierName: targetTier.tierName,
    rewardPower: reward.rewardPower,
    rewardUsdt: 0,
    rewardGram: 0,
    claimedAt: nowTs,
  };
  db.referralCrateClaims.push(claimRecord);

  db.transactions.push({
    id: claimId,
    telegramId: String(telegramId),
    type: 'REFERRAL_CRATE_REWARD',
    tierId: Number(tierId),
    powerGained: reward.rewardPower,
    usdGained: 0,
    gramGained: 0,
    timestamp: nowTs,
  });

  if (isSupabaseConfigured()) {
    try {
      await supabase.from('transactions').upsert({
        id: claimId,
        telegram_id: String(telegramId).trim(),
        type: 'REFERRAL_CRATE_REWARD',
        amount_usd: 0,
        tokens_sold: Number(tierId),
        usd_gained: 0,
        power_gained: reward.rewardPower,
        bonus_power: 0,
        created_at: nowTs,
      }, { onConflict: 'id' });
    } catch (e) {
      console.warn('[Crates] Failed to persist crate claim transaction to Supabase:', e.message);
    }
  }

  saveDb(user);
  await syncUserImmediatelyToSupabase(user);
  addAuditLog('REFERRAL_CRATE_CLAIM', `User ${telegramId} unboxed Tier ${tierId} (${targetTier.tierName}): +${reward.rewardPower} Power`, String(telegramId));

  res.json({
    success: true,
    reward,
    newPower: user.power,
    newUsdBalance: user.usdBalance || 0,
    newGramBalance: user.gramBalance || 0,
    freshReferrals,
  });
  });
});

// 14. Telegram Bot Configuration Endpoints
app.get('/api/bot/config', (req, res) => {
  res.json({
    botUsername: '@teslaFarmbot',
    webAppUrl: BOT_CONFIG.webAppUrl,
    payoutChannelUrl: BOT_CONFIG.payoutChannelUrl,
    infoChannelUrl: BOT_CONFIG.infoChannelUrl,
    photoUrl: BOT_CONFIG.photoUrl,
  });
});

// ============================================================================
// 15. COMPREHENSIVE TESLA MINING ADMIN PANEL API SUITE
// ============================================================================

const ADMIN_SECRET = (process.env.ADMIN_PANEL_PASSWORD || process.env.ADMIN_SECRET || '').trim();
const ADMIN_SESSION_TOKEN = (process.env.ADMIN_SESSION_TOKEN || '').trim() || (
  ADMIN_SECRET
    ? `adm_tok_${crypto.createHmac('sha256', ADMIN_SECRET).update('tesla-admin-session').digest('hex')}`
    : ''
);

function safeSecretEquals(a, b) {
  if (!a || !b) return false;
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

const _adminAuthFailures = new Map();

// Middleware for Admin Protection (constant-time compare)
function requireAdminAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  const adminKey = req.headers['x-admin-key'] || req.query.adminKey;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : adminKey;

  if (ADMIN_SECRET && token && (safeSecretEquals(token, ADMIN_SECRET) || safeSecretEquals(token, ADMIN_SESSION_TOKEN))) {
    return next();
  }
  return res.status(401).json({ error: 'Unauthorized: Invalid Admin Token or Credentials' });
}

// 15.1 Admin Authentication & Session (constant-time compare + brute-force lockout)
app.post('/api/admin/auth', (req, res) => {
  const ip = String(req.headers['x-forwarded-for'] || req.ip || 'unknown').split(',')[0].trim();
  const now = Date.now();
  const rec = _adminAuthFailures.get(ip);
  if (rec && rec.blockedUntil > now) {
    return res.status(429).json({ error: 'Too many failed login attempts. Please wait 10 minutes.' });
  }

  const { password } = req.body;
  if (ADMIN_SECRET && safeSecretEquals(password, ADMIN_SECRET)) {
    _adminAuthFailures.delete(ip);
    addAuditLog('ADMIN_LOGIN', 'Master Admin successfully authenticated', 'SuperAdmin');
    return res.json({
      success: true,
      token: ADMIN_SESSION_TOKEN,
      role: 'SUPER_ADMIN',
      adminUser: 'Master Admin',
      timestamp: Date.now(),
    });
  }

  const count = (rec && (now - rec.firstAt) < 10 * 60 * 1000 ? rec.count : 0) + 1;
  _adminAuthFailures.set(ip, {
    count,
    firstAt: (rec && (now - rec.firstAt) < 10 * 60 * 1000) ? rec.firstAt : now,
    blockedUntil: count >= 8 ? now + 10 * 60 * 1000 : 0,
  });
  return res.status(401).json({ error: 'Invalid master admin password. Please try again.' });
});

// 15.2 Admin Overview / Realtime Platform Telemetry
let lastOverviewSyncTime = 0;
app.get('/api/admin/overview', requireAdminAuth, async (req, res) => {
  const now = Date.now();
  // Fast incremental sync (<50ms, 5s throttle) so newly joined users appear immediately
  if (now - lastOverviewSyncTime > 5 * 1000) {
    try {
      await syncRecentUsersFromSupabase(250);
      lastOverviewSyncTime = now;
    } catch (_) {}
  }
  const users = Object.values(db.users || {}).filter(u => /^\d{6,12}$/.test(String(u.telegramId)));
  const startOfToday = new Date().setHours(0, 0, 0, 0);
  const oneDayAgo = now - 24 * 3600 * 1000;

  let totalPower = 0;
  let activeMiners = 0;
  let totalTokensMined = 0;
  let totalWithdrawn = 0;
  let totalReinvested = 0;
  let totalUsdBalance = 0;
  let joinedToday = 0;
  let onlineLast24h = 0;

  for (const u of users) {
    totalPower += (u.power || 0);
    const isOnline = (u.lastSeenAt || u.agentStartedAt || u.createdAt || 0) >= oneDayAgo || (u.isAgentActive && (!u.agentExpiresAt || u.agentExpiresAt > now));
    if (isOnline) {
      onlineLast24h++;
    }
    if ((u.createdAt || 0) >= startOfToday) {
      joinedToday++;
    }
    if (u.isAgentActive && (!u.agentExpiresAt || u.agentExpiresAt > now)) {
      activeMiners++;
    }
    const live = calculateLiveTokens(u);
    totalTokensMined += (u.tokens || 0) + live;
    totalWithdrawn += (u.totalWithdrawnUsd || 0);
    totalReinvested += (u.totalReinvestedUsd || 0);
    totalUsdBalance += (u.usdBalance || 0);
  }

  let totalUsersCount = users.length;
  if (isSupabaseConfigured()) {
    try {
      const [totalRes, todayRes] = await Promise.all([
        supabase.from('users').select('*', { count: 'exact', head: true }),
        supabase.from('users').select('*', { count: 'exact', head: true }).gte('created_at', startOfToday),
      ]);
      if (typeof totalRes?.count === 'number' && totalRes.count > 0) totalUsersCount = totalRes.count;
      if (typeof todayRes?.count === 'number') joinedToday = Math.max(joinedToday, todayRes.count);
    } catch (_) {}
  }

  const deposits = (db.deposits || []).filter(
    (d) =>
      !String(d.id || '').startsWith('dep_rec_') &&
      !String(d.txHash || '').startsWith('0x_bsc_verified_')
  );
  const totalDeposited = deposits
    .filter((d) => d.status === 'CONFIRMED' || !d.status)
    .reduce((sum, d) => sum + (d.amountUsd || 0), 0);
  const payouts = db.payouts || [];
  const pendingPayouts = payouts.filter((p) => p.status === 'PROCESSING');
  const pendingPayoutsUsd = pendingPayouts.reduce((sum, p) => sum + (p.amountUsd || 0), 0);
  const completedPayouts = payouts.filter((p) => p.status === 'COMPLETED');
  const completedPayoutsUsd = completedPayouts.reduce((sum, p) => sum + (p.amountUsd || 0), 0);

  // Network breakdown for deposits
  const depositByNetwork = {};
  for (const d of deposits) {
    const net = d.network || 'UNKNOWN';
    depositByNetwork[net] = (depositByNetwork[net] || 0) + (d.amountUsd || 0);
  }

  // System stats
  const mem = process.memoryUsage();
  const uptimeSeconds = Math.floor(process.uptime());

  // Recent combined activities (last 20)
  const combined = [
    ...deposits.map((d) => ({ ...d, itemType: 'DEPOSIT' })),
    ...payouts.map((p) => ({ ...p, itemType: 'PAYOUT' })),
    ...(db.transactions || []).map((t) => ({ ...t, itemType: 'TX' })),
  ]
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
    .slice(0, 20);

  res.json({
    metrics: {
      totalUsers: totalUsersCount,
      activeMiners,
      joinedToday,
      onlineLast24h,
      totalPower,
      totalDepositedUsd: Number(totalDeposited.toFixed(2)),
      totalWithdrawnUsd: Number(completedPayoutsUsd.toFixed(2)),
      totalReinvestedUsd: Number(totalReinvested.toFixed(2)),
      totalUserUsdBalance: Number(totalUsdBalance.toFixed(2)),
      totalTokensMined,
      treasuryBalanceUsd: Number((totalDeposited - completedPayoutsUsd).toFixed(2)),
      pendingPayoutsCount: pendingPayouts.length,
      pendingPayoutsUsd,
      completedPayoutsUsd,
      depositByNetwork,
    },
    system: {
      uptimeSeconds,
      nodeVersion: process.version,
      memoryMb: Math.round(mem.rss / 1024 / 1024),
      botPolling: true,
      botUsername: '@teslaFarmbot',
    },
    announcement: db.announcement || { active: false, message: '' },
    maintenance: db.maintenance || { active: false, message: '' },
    recentActivity: combined,
    auditLogs: (db.auditLogs || []).slice(0, 15),
  });
});

// 15.3 Admin Users List (Search, Filter, Pagination, Sorting)
app.get('/api/admin/users', requireAdminAuth, async (req, res) => {
  const { search = '', filter = 'all', sortBy = 'newest', page = 1, limit = 50 } = req.query;
  const now = Date.now();
  // Ensure newly registered users from Supabase are always in cache immediately
  if (now - lastOverviewSyncTime > 5 * 1000) {
    try {
      await syncRecentUsersFromSupabase(250);
      lastOverviewSyncTime = now;
    } catch (_) {}
  }
  
  // Pre-calculate referral counts map
  const refCounts = {};
  for (const u of Object.values(db.users || {})) {
    if (u.referredBy) {
      refCounts[u.referredBy] = (refCounts[u.referredBy] || 0) + 1;
    }
  }

  // Ensure only real Telegram accounts (numeric IDs 6-12 digits) are served
  let list = Object.values(db.users || {})
    .filter(u => /^\d{6,12}$/.test(String(u.telegramId)))
    .map(u => {
      const pending = calculateLiveTokens(u);
      const isBanned = isUserBanned(u.telegramId);
      const referralsCount = refCounts[u.telegramId] || 0;
      const isSuspicious = (u.totalWithdrawnUsd || 0) > 0 && (u.totalDepositedUsd || 0) === 0;

      return {
        ...u,
        liveTokens: Number(((u.tokens || 0) + pending).toFixed(4)),
        isBanned,
        banInfo: isBanned ? db.bannedUsers[String(u.telegramId)] : null,
        referralsCount,
        isSuspicious,
        verificationTag: u.verificationTag || (isSuspicious ? 'SUSPICIOUS' : (u.totalDepositedUsd || 0) > 0 ? 'VERIFIED_LEGIT' : 'UNVERIFIED'),
      };
    });

  if (search.trim()) {
    const q = search.trim().toLowerCase();
    list = list.filter(u =>
      String(u.telegramId).toLowerCase().includes(q) ||
      (u.username && u.username.toLowerCase().includes(q)) ||
      (u.fullName && u.fullName.toLowerCase().includes(q)) ||
      (u.referralCode && u.referralCode.toLowerCase().includes(q))
    );
  }

  // Time boundaries for joined today and online last day
  const oneDayAgo = now - 24 * 3600 * 1000;
  const startOfToday = new Date().setHours(0, 0, 0, 0);

  if (filter === 'active') {
    list = list.filter(u => u.isAgentActive && (!u.agentExpiresAt || u.agentExpiresAt > now));
  } else if (filter === 'inactive') {
    list = list.filter(u => !u.isAgentActive || (u.agentExpiresAt && u.agentExpiresAt <= now));
  } else if (filter === 'joined_today') {
    list = list.filter(u => (u.createdAt || 0) >= startOfToday);
  } else if (filter === 'online_24h') {
    list = list.filter(u => (u.lastSeenAt || u.agentStartedAt || u.createdAt || 0) >= oneDayAgo || (u.isAgentActive && (!u.agentExpiresAt || u.agentExpiresAt > now)));
  } else if (filter === 'depositors') {
    list = list.filter(u => (u.totalDepositedUsd || 0) > 0);
  } else if (filter === 'banned') {
    list = list.filter(u => u.isBanned);
  } else if (filter === 'suspicious') {
    list = list.filter(u => u.isSuspicious || u.verificationTag === 'SUSPICIOUS' || u.verificationTag === 'BOT_FLAGGED');
  }

  // Sorting
  if (sortBy === 'oldest') {
    list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  } else if (sortBy === 'balance_desc') {
    list.sort((a, b) => (b.usdBalance || 0) - (a.usdBalance || 0));
  } else if (sortBy === 'power_desc') {
    list.sort((a, b) => (b.power || 0) - (a.power || 0));
  } else if (sortBy === 'deposited_desc') {
    list.sort((a, b) => (b.totalDepositedUsd || 0) - (a.totalDepositedUsd || 0));
  } else if (sortBy === 'withdrawn_desc') {
    list.sort((a, b) => (b.totalWithdrawnUsd || 0) - (a.totalWithdrawnUsd || 0));
  } else if (sortBy === 'referrals_desc') {
    list.sort((a, b) => (b.referralsCount || 0) - (a.referralsCount || 0));
  } else {
    // default: newest
    list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  const total = list.length;
  const p = Math.max(1, parseInt(page));
  const l = Math.max(1, parseInt(limit));
  const paged = list.slice((p - 1) * l, p * l);

  res.json({
    total,
    page: p,
    limit: l,
    totalPages: Math.ceil(total / l),
    users: paged,
  });
});

// 15.3b Deep Forensic User Investigation & Full Activity Audit Trail
app.get('/api/admin/users/:telegramId/deep', requireAdminAuth, (req, res) => {
  const { telegramId } = req.params;
  const id = String(telegramId);
  const user = db.users[id];
  if (!user) {
    return res.status(404).json({ error: 'User not found in database' });
  }

  const now = Date.now();
  const pendingTokens = calculateLiveTokens(user);
  const isBanned = isUserBanned(id);
  const math = getEffectiveMath();

  // 1. Referral Genealogy: Upline
  let uplineUser = null;
  if (user.referredBy && db.users[String(user.referredBy)]) {
    const up = db.users[String(user.referredBy)];
    uplineUser = {
      telegramId: up.telegramId,
      username: up.username,
      fullName: up.fullName,
      joinedAt: up.createdAt,
      isBanned: isUserBanned(up.telegramId),
      totalDepositedUsd: up.totalDepositedUsd || 0,
      power: up.power || 0,
    };
  }

  // 1b. Referral Genealogy: Downline List
  const downlineMap = new Map();
  // Check recorded referral commissions
  for (const ref of (db.referrals || [])) {
    if (String(ref.referrerId) === id) {
      const friendId = String(ref.referredId);
      const friendObj = db.users[friendId] || {};
      downlineMap.set(friendId, {
        telegramId: friendId,
        name: ref.name || friendObj.fullName || friendObj.username || `Miner #${friendId.slice(-4)}`,
        username: friendObj.username || null,
        joinedAt: ref.joinedAt || friendObj.createdAt || user.createdAt,
        totalDepositedUsd: friendObj.totalDepositedUsd || 0,
        power: friendObj.power || 100,
        isAgentActive: friendObj.isAgentActive || false,
        commissionEarnedTokens: ref.commissionEarnedTokens || 0,
        commissionEarnedUsd: ref.commissionEarnedUsd || 0,
        level: ref.level || 1,
      });
    }
  }
  // Check users table for referredBy === id
  for (const [uid, u] of Object.entries(db.users || {})) {
    if (String(u.referredBy) === id && !downlineMap.has(uid)) {
      downlineMap.set(uid, {
        telegramId: uid,
        name: u.fullName || u.username || `Miner #${uid.slice(-4)}`,
        username: u.username || null,
        joinedAt: u.createdAt || user.createdAt,
        totalDepositedUsd: u.totalDepositedUsd || 0,
        power: u.power || 100,
        isAgentActive: u.isAgentActive || false,
        commissionEarnedTokens: 0,
        commissionEarnedUsd: 0,
        level: 1,
      });
    }
  }
  const downlineList = Array.from(downlineMap.values()).sort((a, b) => (b.joinedAt || 0) - (a.joinedAt || 0));

  const totalCommissionTokens = downlineList.reduce((acc, d) => acc + (d.commissionEarnedTokens || 0), 0);
  const totalCommissionUsd = totalCommissionTokens * math.USD_PER_TOKEN;

  // 2. Anti-Cheat & Legitimacy Risk Assessment
  const riskSignals = [];
  let riskScore = 0;

  const userPayouts = (db.payouts || []).filter(p => String(p.telegramId) === id);
  const userDeposits = (db.deposits || []).filter(d => String(d.telegramId) === id);
  const totalRequestedPayoutUsd = userPayouts.reduce((acc, p) => acc + (p.amountUsd || 0), 0);

  // Check 1: Payout without deposits
  if (totalRequestedPayoutUsd > 0 && (user.totalDepositedUsd || 0) <= 0) {
    riskSignals.push({
      type: 'PAYOUT_WITHOUT_DEPOSIT',
      title: 'Withdrawal Without Deposit',
      description: `User requested $${totalRequestedPayoutUsd.toFixed(2)} USD in payouts without any verified deposits.`,
      severity: 'HIGH',
    });
    riskScore += 45;
  }

  // Check 2: Circular referral loop
  if (uplineUser && uplineUser.telegramId) {
    const uplineRecord = db.users[String(uplineUser.telegramId)];
    if (uplineRecord && String(uplineRecord.referredBy) === id) {
      riskSignals.push({
        type: 'CIRCULAR_REFERRAL_LOOP',
        title: 'Circular Referral Fraud',
        description: `Mutual invite loop detected between ${id} and ${uplineUser.telegramId}.`,
        severity: 'CRITICAL',
      });
      riskScore += 60;
    }
  }

  // Check 3: Ghost Referral Farm
  if (downlineList.length >= 4) {
    const inactiveCount = downlineList.filter(d => d.totalDepositedUsd === 0 && d.power <= 100).length;
    const inactiveRatio = inactiveCount / downlineList.length;
    if (inactiveRatio >= 0.8) {
      riskSignals.push({
        type: 'GHOST_REFERRAL_FARM',
        title: 'Suspected Referral Bot Farm',
        description: `${inactiveCount} of ${downlineList.length} (${Math.round(inactiveRatio * 100)}%) invited friends have 0 deposits and default starter hashrate.`,
        severity: 'MEDIUM',
      });
      riskScore += 25;
    }
  }

  // Check 4: Upline is Banned
  if (uplineUser && uplineUser.isBanned) {
    riskSignals.push({
      type: 'BANNED_SPONSOR',
      title: 'Invited by Banned User',
      description: `Referrer (${uplineUser.telegramId}) was flagged or banned by administration.`,
      severity: 'MEDIUM',
    });
    riskScore += 20;
  }

  let legitimacyStatus = 'LEGITIMATE';
  if (user.verificationTag) {
    legitimacyStatus = user.verificationTag;
  } else if (riskScore >= 50) {
    legitimacyStatus = 'HIGH_RISK_BOT';
  } else if (riskScore >= 20) {
    legitimacyStatus = 'SUSPICIOUS';
  } else {
    legitimacyStatus = (user.totalDepositedUsd || 0) > 0 ? 'VERIFIED_LEGIT' : 'LEGITIMATE';
  }

  // 3. Complete Chronological User Activity Ledger
  const timeline = [];

  // Account creation
  timeline.push({
    id: `ev_reg_${user.createdAt || 0}`,
    type: 'ACCOUNT_CREATED',
    title: 'Account Registered',
    timestamp: user.createdAt || Date.now(),
    details: `Miner joined Tesla Mining Farm${user.referredBy ? ` via sponsor ${user.referredBy}` : ' directly'}.`,
    badge: 'REGISTRATION',
    badgeColor: 'bg-blue-500/20 text-blue-400',
  });

  // Deposits
  for (const dep of userDeposits) {
    timeline.push({
      id: dep.id,
      type: 'DEPOSIT',
      title: `Deposit Credited: $${Number(dep.amountUsd).toFixed(2)} USD`,
      timestamp: dep.timestamp,
      details: `Network: ${dep.network} | TxHash: ${dep.txHash || 'N/A'}${dep.note ? ` | Note: ${dep.note}` : ''}`,
      amountUsd: dep.amountUsd,
      status: dep.status,
      badge: 'DEPOSIT',
      badgeColor: 'bg-emerald-500/20 text-emerald-400',
    });
  }

  // Payouts
  for (const p of userPayouts) {
    timeline.push({
      id: p.id,
      type: 'PAYOUT',
      title: `Payout Request: $${Number(p.amountUsd).toFixed(4)} USD`,
      timestamp: p.timestamp,
      details: `Network: ${p.network} | Destination: ${p.address}${p.txHash ? ` | Tx: ${p.txHash}` : ''}${p.rejectReason ? ` | Rejection Note: ${p.rejectReason}` : ''}`,
      amountUsd: p.amountUsd,
      status: p.status,
      badge: p.status === 'COMPLETED' ? 'PAYOUT_PAID' : p.status === 'REJECTED' ? 'PAYOUT_REFUNDED' : 'PAYOUT_PENDING',
      badgeColor: p.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-400' : p.status === 'REJECTED' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400',
    });
  }

  // Transactions (Power purchase, Token sell, Reinvest)
  const userTx = (db.transactions || []).filter(t => String(t.telegramId) === id);
  for (const t of userTx) {
    if (t.type === 'POWER_PURCHASE') {
      timeline.push({
        id: t.id,
        type: 'POWER_PURCHASE',
        title: `Purchased +${Number(t.powerGained).toLocaleString()} Power`,
        timestamp: t.timestamp,
        details: `Spent $${Number(t.amountUsd).toFixed(2)} USD to boost mining rate.`,
        amountUsd: t.amountUsd,
        powerGained: t.powerGained,
        badge: 'POWER_UPGRADE',
        badgeColor: 'bg-cyan-500/20 text-cyan-400',
      });
    } else if (t.type === 'TOKEN_SELL') {
      timeline.push({
        id: t.id,
        type: 'TOKEN_SELL',
        title: `Exchanged ${Number(t.tokensSold).toFixed(4)} Tokens`,
        timestamp: t.timestamp,
        details: `Sold mined tokens for $${Number(t.usdGained).toFixed(4)} USD.`,
        tokensSold: t.tokensSold,
        usdGained: t.usdGained,
        badge: 'TOKEN_SWAP',
        badgeColor: 'bg-purple-500/20 text-purple-400',
      });
    } else if (t.type === 'REINVEST') {
      timeline.push({
        id: t.id,
        type: 'REINVEST',
        title: `Reinvested $${Number(t.amountUsd).toFixed(2)} USD`,
        timestamp: t.timestamp,
        details: `Received +${Number(t.powerGained).toLocaleString()} Power (+${t.bonusPower} bonus hashrate).`,
        amountUsd: t.amountUsd,
        powerGained: t.powerGained,
        badge: 'REINVEST',
        badgeColor: 'bg-teal-500/20 text-teal-400',
      });
    }
  }

  // Admin audit logs relating to this user
  const userAudits = (db.auditLogs || []).filter(a => a.details && a.details.includes(id));
  for (const a of userAudits) {
    timeline.push({
      id: a.id,
      type: 'ADMIN_ACTION',
      title: `Admin Action: ${a.action}`,
      timestamp: a.timestamp,
      details: `${a.details} (performed by ${a.adminUser})`,
      badge: 'ADMIN_ACTION',
      badgeColor: 'bg-red-500/20 text-red-400',
    });
  }

  // Sort chronological descending (latest first)
  timeline.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  res.json({
    user: {
      ...user,
      liveTokens: Number(((user.tokens || 0) + pendingTokens).toFixed(4)),
      isBanned,
      banInfo: isBanned ? db.bannedUsers[id] : null,
      adminNotes: user.adminNotes || '',
      verificationTag: user.verificationTag || 'UNVERIFIED',
    },
    metrics: {
      totalDepositedUsd: user.totalDepositedUsd || 0,
      totalWithdrawnUsd: user.totalWithdrawnUsd || 0,
      totalReinvestedUsd: user.totalReinvestedUsd || 0,
      netTreasuryProfitUsd: (user.totalDepositedUsd || 0) - (user.totalWithdrawnUsd || 0),
      totalDownlineCount: downlineList.length,
      totalCommissionTokens,
      totalCommissionUsd,
    },
    referralGenealogy: {
      upline: uplineUser,
      downline: downlineList,
    },
    fraudAnalysis: {
      riskScore,
      legitimacyStatus,
      riskSignals,
    },
    timeline,
  });
});

// 15.3c Save Admin Notes & Custom Verification Tag on User
app.post('/api/admin/users/:telegramId/notes', requireAdminAuth, async (req, res) => {
  const { telegramId } = req.params;
  const { notes, verificationTag } = req.body;
  const user = await ensureUser(telegramId);
  if (notes !== undefined) user.adminNotes = notes;
  if (verificationTag !== undefined) user.verificationTag = verificationTag;
  saveDb(user);
  addAuditLog('USER_NOTES_UPDATE', `Updated dossier notes/tag on miner ${telegramId} (${verificationTag || 'tag unchanged'})`, 'SuperAdmin');
  res.json({ success: true, message: 'Dossier notes and verification status saved!', user });
});


// 15.4 Admin Adjust User Balance / Power / Session
app.post('/api/admin/users/adjust', requireAdminAuth, async (req, res) => {
  const { telegramId, usdDelta, tokensDelta, powerDelta, isAgentActive, resetSession, reason } = req.body;
  if (!telegramId) return res.status(400).json({ error: 'telegramId is required' });
  await ensureUser(telegramId);
  const user = adjustUser(telegramId, {
    usdDelta: parseFloat(usdDelta) || 0,
    tokensDelta: parseFloat(tokensDelta) || 0,
    powerDelta: parseInt(powerDelta) || 0,
    isAgentActive,
    resetSession,
  }, 'SuperAdmin');
  res.json({ success: true, message: 'User adjusted successfully', user });
});

// 15.5 Ban & Unban User
app.post('/api/admin/users/ban', requireAdminAuth, (req, res) => {
  const { telegramId, reason } = req.body;
  banUser(telegramId, reason || 'Banned by admin', 'SuperAdmin');
  res.json({ success: true, message: `User ${telegramId} banned` });
});

app.post('/api/admin/users/unban', requireAdminAuth, (req, res) => {
  const { telegramId } = req.body;
  unbanUser(telegramId, 'SuperAdmin');
  res.json({ success: true, message: `User ${telegramId} unbanned` });
});

// 15.6 Delete User
app.delete('/api/admin/users/:telegramId', requireAdminAuth, (req, res) => {
  const { telegramId } = req.params;
  deleteUser(telegramId, 'SuperAdmin');
  res.json({ success: true, message: `User ${telegramId} deleted` });
});

// 15.7 Create / Update Test User
app.post('/api/admin/users/create', requireAdminAuth, async (req, res) => {
  const { telegramId, username, fullName, usdBalance, power, tokens, totalDepositedUsd } = req.body;
  if (!telegramId) return res.status(400).json({ error: 'telegramId is required' });
  const user = await ensureUser(telegramId);
  if (username) user.username = username;
  if (fullName) user.fullName = fullName;
  if (!isNaN(parseFloat(usdBalance))) user.usdBalance = parseFloat(usdBalance);
  if (!isNaN(parseInt(power))) user.power = parseInt(power);
  if (!isNaN(parseFloat(tokens))) user.tokens = parseFloat(tokens);
  if (!isNaN(parseFloat(totalDepositedUsd))) user.totalDepositedUsd = parseFloat(totalDepositedUsd);
  saveDb(user);
  addAuditLog('USER_CREATE', `Created/Updated test user ${telegramId}`, 'SuperAdmin');
  res.json({ success: true, user });
});

// 15.8 Deposits Management
app.get('/api/admin/deposits', requireAdminAuth, async (req, res) => {
  // If deposits are empty but depositors exist, auto-reconcile from Supabase and user totals
  if ((!db.deposits || db.deposits.length === 0) && Object.values(db.users || {}).some(u => (u.totalDepositedUsd || 0) > 0)) {
    await reconcileDepositsAndPayouts();
  }
  const { network, search } = req.query;
  let list = [...(db.deposits || [])].filter(
    (d) =>
      !String(d.id || '').startsWith('dep_rec_') &&
      !String(d.txHash || '').startsWith('0x_bsc_verified_')
  );
  if (network && network !== 'ALL') {
    list = list.filter(d => d.network === network);
  }
  if (search) {
    const q = search.trim().toLowerCase();
    list = list.filter(d =>
      String(d.telegramId).toLowerCase().includes(q) ||
      (d.txHash && d.txHash.toLowerCase().includes(q))
    );
  }
  // Enrich with user profile info and real crypto amounts
  list = list.map(d => {
    const u = db.users[String(d.telegramId)] || {};
    let cryptoAmount = d.cryptoAmount;
    let currency = d.currency;
    if (!cryptoAmount) {
      if (d.network && d.network.includes('USDC')) {
        cryptoAmount = d.amountUsd;
        currency = 'USDC';
      } else if (d.network && d.network.includes('USDT')) {
        cryptoAmount = d.amountUsd;
        currency = 'USDT';
      } else if (d.network === 'GRAM' || d.network === 'TON') {
        currency = 'TON';
        if (Math.abs((d.amountUsd || 0) - 10.35) < 0.15) cryptoAmount = 9.0;
        else if (Math.abs((d.amountUsd || 0) - 3.66) < 0.15) cryptoAmount = 3.0;
        else cryptoAmount = Number(((d.amountUsd || 0) / 1.15).toFixed(2));
      } else {
        cryptoAmount = d.amountUsd;
        currency = d.network || 'USD';
      }
    }
    return {
      ...d,
      cryptoAmount,
      currency,
      username: u.username || '',
      fullName: u.fullName || '',
    };
  });
  list.sort((a, b) => (b.timestamp || b.createdAt || 0) - (a.timestamp || a.createdAt || 0));
  res.json(list);
});

// 15.8b On-Demand Reconcile Blockchain Deposits Ledger
app.post('/api/admin/deposits/reconcile', requireAdminAuth, async (req, res) => {
  await reconcileDepositsAndPayouts();
  res.json({
    success: true,
    message: `Reconciliation complete. ${db.deposits.length} deposits, ${db.payouts.length} payouts synchronized with live blockchain records.`,
    depositsCount: db.deposits.length,
    payoutsCount: db.payouts.length,
    deposits: db.deposits,
  });
});

// Delete / Void Deposit Record (with optional user rollback)
app.delete('/api/admin/deposits/:id', requireAdminAuth, (req, res) => {
  const { id } = req.params;
  const { rollbackUser } = req.query;
  const index = (db.deposits || []).findIndex(
    d => d.id === id || (d.txHash && d.txHash.toLowerCase() === id.toLowerCase())
  );
  if (index === -1) {
    return res.status(404).json({ error: 'Deposit record not found' });
  }
  const [removed] = db.deposits.splice(index, 1);
  if (rollbackUser === 'true' && removed) {
    const user = db.users[removed.telegramId];
    if (user) {
      user.usdBalance = Math.max(0, Number(((user.usdBalance || 0) - (removed.amountUsd || 0)).toFixed(4)));
      user.totalDepositedUsd = Math.max(0, Number(((user.totalDepositedUsd || 0) - (removed.amountUsd || 0)).toFixed(4)));
      user.power = Math.max(100, (user.power || 100) - (removed.powerGained || Math.floor((removed.amountUsd || 0) * 10000)));
      saveDb(user);
    }
  } else {
    saveDb();
  }
  addAuditLog('DEPOSIT_DELETE', `Deleted deposit ${removed.id} ($${removed.amountUsd} USD) for user ${removed.telegramId}`, 'SuperAdmin');
  res.json({ success: true, message: `Deposit ${removed.id} removed`, removed });
});

// Clear All Deposits
app.post('/api/admin/deposits/clear-all', requireAdminAuth, (req, res) => {
  const count = (db.deposits || []).length;
  db.deposits = [];
  saveDb();
  addAuditLog('DEPOSITS_CLEAR', `Cleared all ${count} deposit ledger records`, 'SuperAdmin');
  res.json({ success: true, message: `Cleared ${count} deposits` });
});

// 15.9 Manual Deposit Injection
app.post('/api/admin/deposits/manual', requireAdminAuth, async (req, res) => {
  try {
    const { telegramId, network, amountUsd, txHash, note } = req.body;
    const amount = parseFloat(amountUsd);
    if (!telegramId || isNaN(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Valid telegramId and positive amountUsd required' });
    }
    const result = await creditUserDeposit({
      telegramId: String(telegramId),
      networkId: network || 'GRAM',
      amountUsd: amount,
      txHash: txHash || `MANUAL_CREDIT_${Date.now()}`,
      note: note || 'Credited manually by Admin',
      isAuto: false,
    });
    addAuditLog('MANUAL_DEPOSIT', `Credited $${amount.toFixed(2)} to ${telegramId} (${network || 'GRAM'})`, 'SuperAdmin');
    res.json({ success: true, message: `Credited $${amount.toFixed(2)} USD to user ${telegramId}`, record: result.depositRecord, user: result.user });
  } catch (err) {
    console.error('Error in manual deposit injection:', err);
    res.status(500).json({ error: err.message || 'Failed to credit deposit' });
  }
});

// 15.9a Admin Deposit Backfill (Record-Only — does NOT re-credit balance/power)
// Use when a user was already credited (power/balance correct) but the deposit record is missing from the ledger.
app.post('/api/admin/deposits/backfill', requireAdminAuth, async (req, res) => {
  try {
    const { telegramId, network, amountUsd, txHash, note } = req.body;
    const amount = parseFloat(amountUsd);
    if (!telegramId || isNaN(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Valid telegramId and positive amountUsd required' });
    }
    const result = await creditUserDeposit({
      telegramId: String(telegramId),
      networkId: network || 'GRAM',
      amountUsd: amount,
      txHash: txHash || `BACKFILL_${Date.now()}`,
      note: note || 'Admin backfill: deposit record reconciled (user already credited)',
      isAuto: false,
      backfillOnly: true,
    });
    addAuditLog('BACKFILL_DEPOSIT', `Backfilled deposit record $${amount.toFixed(2)} for ${telegramId} (${network || 'GRAM'}) — balance/power unchanged`, 'SuperAdmin');
    res.json({ success: true, message: `Deposit record backfilled for user ${telegramId} — balance and power NOT changed`, record: result.depositRecord });
  } catch (err) {
    console.error('Error in deposit backfill:', err);
    res.status(500).json({ error: err.message || 'Failed to backfill deposit record' });
  }
});

// 15.9b Admin Bot Settings (Set / Get Admin Telegram ID & Channels)
app.get('/api/admin/bot-config', requireAdminAuth, (req, res) => {
  res.json({
    adminId: BOT_CONFIG.adminId,
    payoutChannelUrl: BOT_CONFIG.payoutChannelUrl,
    infoChannelUrl: BOT_CONFIG.infoChannelUrl,
  });
});

app.post('/api/admin/bot-config', requireAdminAuth, (req, res) => {
  const { adminId, payoutChannelUrl, infoChannelUrl } = req.body;
  if (adminId) setAdminTelegramId(adminId);
  if (payoutChannelUrl) setPayoutChannel(payoutChannelUrl);
  if (infoChannelUrl) setInfoChannel(infoChannelUrl);
  addAuditLog('BOT_CONFIG_UPDATE', `Updated Bot adminId: ${adminId || 'unchanged'}`, 'SuperAdmin');
  res.json({ success: true, botConfig: BOT_CONFIG });
});

// 15.10 Payouts Approval & Rejection Queue
app.get('/api/admin/payouts', requireAdminAuth, (req, res) => {
  const { status, search } = req.query;
  let list = [...(db.payouts || [])];
  if (status && status !== 'ALL') {
    if (status === 'PENDING' || status === 'PROCESSING') {
      list = list.filter(p => p.status === 'PENDING' || p.status === 'PROCESSING');
    } else if (status === 'APPROVED' || status === 'COMPLETED' || status === 'PAID') {
      list = list.filter(p => p.status === 'APPROVED' || p.status === 'COMPLETED' || p.status === 'PAID');
    } else {
      list = list.filter(p => p.status === status);
    }
  }
  if (search) {
    const q = search.trim().toLowerCase();
    list = list.filter(p =>
      String(p.telegramId).toLowerCase().includes(q) ||
      (p.address && p.address.toLowerCase().includes(q))
    );
  }
  // Enrich with user profile info
  list = list.map(p => {
    const u = db.users[String(p.telegramId)] || {};
    return {
      ...p,
      username: u.username || '',
      fullName: u.fullName || '',
    };
  });
  list.sort((a, b) => (b.timestamp || b.createdAt || 0) - (a.timestamp || a.createdAt || 0));
  res.json(list);
});

app.post('/api/admin/payouts/action', requireAdminAuth, async (req, res) => {
  const { payoutId, action, txHash, rejectReason, silent } = req.body;
  const payout = (db.payouts || []).find(p => p.id === payoutId);
  if (!payout) return res.status(404).json({ error: 'Payout request not found' });

  if (action === 'APPROVE') {
    payout.status = 'COMPLETED';
    payout.processedAt = Date.now();
    payout.txHash = txHash || `0x${Math.random().toString(16).substring(2, 20)}...`;
    saveDb();
    syncPayoutToSupabase(payout);
    addAuditLog('PAYOUT_APPROVE', `Approved payout ${payoutId} of $${payout.amountUsd} to user ${payout.telegramId}`, 'SuperAdmin');
    
    // Send live user notification strictly to that specific user ONLY (never broadcast!)
    if (payout.telegramId && !silent) {
      try {
        const payoutText = `🚀💸✅ <b>WITHDRAWAL SETTLEMENT CONFIRMED!</b> 💎\n\nYour payout request of <b>$${Number(payout.amountUsd).toFixed(2)} USD</b> has been approved and sent to your wallet.\n\n🌐 Network: ${payout.network}\n💼 Destination: <code>${payout.address}</code>\n🔗 TX Hash: <code>${payout.txHash}</code>\n\nThank you for mining with Tesla Mining Farm!`;
        await tgRequest('sendMessage', {
          chat_id: String(payout.telegramId),
          text: formatTelegramHtml(payoutText),
          parse_mode: 'HTML',
          message_effect_id: TELEGRAM_MESSAGE_EFFECTS.fire,
          reply_markup: {
            inline_keyboard: [
              [
                formatButtonWithCustomEmoji({
                  text: 'Open Tesla Mining App',
                  web_app: { url: `${BOT_CONFIG.webAppUrl}?tgId=${payout.telegramId}` },
                  icon_custom_emoji_id: BUTTON_EMOJI_MAP['⚡']
                })
              ],
              [
                formatButtonWithCustomEmoji({
                  text: 'Official Payouts Proofs',
                  url: BOT_CONFIG.payoutChannelUrl,
                  icon_custom_emoji_id: BUTTON_EMOJI_MAP['💸']
                })
              ]
            ]
          }
        });
      } catch (e) {
        console.warn('Error sending payout confirmation to user:', e.message);
      }
    }

    return res.json({ success: true, message: `Payout of $${payout.amountUsd} approved!`, payout });
  } else if (action === 'REJECT') {
    payout.status = 'REJECTED';
    payout.processedAt = Date.now();
    payout.rejectReason = rejectReason || 'Declined by Administrator';
    // Refund USD balance to user!
    const user = await ensureUser(payout.telegramId);
    user.usdBalance = Number(((user.usdBalance || 0) + payout.amountUsd).toFixed(4));
    user.totalWithdrawnUsd = Math.max(0, Number(((user.totalWithdrawnUsd || 0) - payout.amountUsd).toFixed(4)));
    saveDb(user);
    syncPayoutToSupabase(payout);
    addAuditLog('PAYOUT_REJECT', `Rejected payout ${payoutId} ($${payout.amountUsd}) and refunded user ${payout.telegramId}: ${payout.rejectReason}`, 'SuperAdmin');
    
    // Only send notification if NOT silent (never broadcast!)
    if (payout.telegramId && !silent && req.body.silent !== true) {
      try {
        const declineText = `⚠️⚡💬 <b>WITHDRAWAL REQUEST DECLINED</b> ℹ️\n\nYour payout request of <b>$${Number(payout.amountUsd).toFixed(2)} USD</b> was declined.\nReason: <i>${payout.rejectReason}</i>\n\nFunds have been fully refunded to your available balance.`;
        await tgRequest('sendMessage', {
          chat_id: String(payout.telegramId),
          text: formatTelegramHtml(declineText),
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [
              [
                formatButtonWithCustomEmoji({
                  text: 'Open Tesla Mining App',
                  web_app: { url: `${BOT_CONFIG.webAppUrl}?tgId=${payout.telegramId}` },
                  icon_custom_emoji_id: BUTTON_EMOJI_MAP['⚡']
                })
              ],
              [
                formatButtonWithCustomEmoji({
                  text: 'Contact 24/7 Support',
                  url: 'https://t.me/TeslaOfficalSupport',
                  icon_custom_emoji_id: BUTTON_EMOJI_MAP['💬']
                })
              ]
            ]
          }
        });
      } catch (e) {
        console.warn('Error sending payout rejection to user:', e.message);
      }
    }

    return res.json({ success: true, message: `Payout rejected and $${payout.amountUsd} refunded to user`, payout, user });
  }
  return res.status(400).json({ error: 'Invalid action: must be APPROVE or REJECT' });
});

app.post('/api/admin/payouts/bulk-action', requireAdminAuth, async (req, res) => {
  const { action, rejectReason } = req.body || {};
  if (action !== 'APPROVE' && action !== 'REJECT') {
    return res.status(400).json({ error: 'Invalid action: must be APPROVE or REJECT' });
  }

  const pending = (db.payouts || []).filter(p => p.status === 'PROCESSING' || p.status === 'PENDING');
  let processed = 0;

  for (const payout of pending) {
    if (action === 'APPROVE') {
      payout.status = 'COMPLETED';
      payout.processedAt = Date.now();
      payout.txHash = payout.txHash || `0x${Math.random().toString(16).substring(2, 20)}...`;
      syncPayoutToSupabase(payout);
      processed++;
    } else {
      payout.status = 'REJECTED';
      payout.processedAt = Date.now();
      payout.rejectReason = rejectReason || 'Declined by Administrator';
      const user = await ensureUser(payout.telegramId);
      user.usdBalance = Number(((user.usdBalance || 0) + (Number(payout.amountUsd) || 0)).toFixed(4));
      user.totalWithdrawnUsd = Math.max(0, Number(((user.totalWithdrawnUsd || 0) - (Number(payout.amountUsd) || 0)).toFixed(4)));
      saveDb(user);
      syncPayoutToSupabase(payout);
      processed++;
    }
  }

  saveDb();
  addAuditLog(
    action === 'APPROVE' ? 'PAYOUT_SILENT_APPROVE_ALL' : 'PAYOUT_SILENT_REJECT_ALL',
    `Silently ${action === 'APPROVE' ? 'approved' : 'rejected & refunded'} ${processed} pending withdrawal requests`,
    'SuperAdmin'
  );

  return res.json({
    success: true,
    processed,
    action,
    message: `Silently ${action === 'APPROVE' ? 'approved' : 'rejected & refunded'} ${processed} pending withdrawals (0 Telegram notifications sent).`,
  });
});

// 15.11 Dynamic Settings Management
app.get('/api/admin/settings', requireAdminAuth, (req, res) => {
  res.json({
    settings: db.settings,
    math: getEffectiveMath(),
  });
});

app.post('/api/admin/settings', requireAdminAuth, (req, res) => {
  const newSettings = req.body || {};
  // STRICT SECURITY: Master receiving wallets and deposit networks are permanently immutable
  delete newSettings.masterWallets;
  delete newSettings.depositNetworks;
  delete newSettings.networks;
  delete newSettings.MASTER_WALLETS;
  delete newSettings.DEPOSIT_NETWORKS;

  db.settings = {
    ...db.settings,
    ...newSettings,
    masterWallets: { ...AILAB_MATH.MASTER_WALLETS },
    depositNetworks: [...AILAB_MATH.DEPOSIT_NETWORKS],
  };
  saveDb();
  addAuditLog('SETTINGS_UPDATE', 'Updated system economy & math configurations (Master Wallets remain permanently locked)', 'SuperAdmin');
  res.json({ success: true, message: 'Settings updated successfully. Master receiving addresses are permanently locked.', settings: db.settings });
});

// 15.12 Tasks / Quests Management
app.get('/api/admin/tasks', requireAdminAuth, (req, res) => {
  res.json(db.tasks || []);
});

app.post('/api/admin/tasks', requireAdminAuth, (req, res) => {
  const task = req.body;
  if (!task.id) task.id = `task_${Date.now()}`;
  task.maxClicks = !isNaN(parseInt(task.maxClicks)) ? parseInt(task.maxClicks) : 0;
  task.clicks = !isNaN(parseInt(task.clicks)) ? parseInt(task.clicks) : 0;
  task.active = task.active !== false;
  let savedTask = task;
  const idx = (db.tasks || []).findIndex(t => t.id === task.id);
  if (idx >= 0) {
    db.tasks[idx] = { ...db.tasks[idx], ...task };
    savedTask = db.tasks[idx];
  } else {
    if (!db.tasks) db.tasks = [];
    db.tasks.push(task);
  }
  saveDb();
  syncTaskToSupabase(savedTask);
  addAuditLog('TASK_UPDATE', `Saved task ${task.id} (${task.title}, maxClicks: ${task.maxClicks})`, 'SuperAdmin');
  res.json({ success: true, tasks: db.tasks });
});

// Reset clicks counter for a campaign task
app.post('/api/admin/tasks/:taskId/reset-clicks', requireAdminAuth, (req, res) => {
  const { taskId } = req.params;
  const task = (db.tasks || []).find(t => t.id === taskId);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  task.clicks = 0;
  saveDb();
  syncTaskToSupabase(task);
  addAuditLog('TASK_RESET_CLICKS', `Reset clicks to 0 for task ${taskId}`, 'SuperAdmin');
  res.json({ success: true, message: 'Task clicks reset to 0', task, tasks: db.tasks });
});

// Pause / Resume task
app.post('/api/admin/tasks/:taskId/toggle-active', requireAdminAuth, (req, res) => {
  const { taskId } = req.params;
  const task = (db.tasks || []).find(t => t.id === taskId);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  task.active = task.active === false ? true : false;
  saveDb();
  syncTaskToSupabase(task);
  addAuditLog('TASK_TOGGLE_ACTIVE', `Toggled task ${taskId} active: ${task.active}`, 'SuperAdmin');
  res.json({ success: true, message: `Task ${task.active ? 'resumed' : 'paused'}`, task, tasks: db.tasks });
});

app.delete('/api/admin/tasks/:taskId', requireAdminAuth, async (req, res) => {
  const { taskId } = req.params;
  db.tasks = (db.tasks || []).filter(t => String(t.id) !== String(taskId));
  saveDb();
  await deleteTaskFromSupabase(taskId);
  addAuditLog('TASK_DELETE', `Deleted task ${taskId}`, 'SuperAdmin');
  res.json({ success: true, tasks: db.tasks });
});

// 15.13 System Announcement Banner
app.get('/api/admin/announcement', requireAdminAuth, (req, res) => {
  res.json(db.announcement || {});
});

app.post('/api/admin/announcement', requireAdminAuth, (req, res) => {
  const { active, message, type, link } = req.body;
  db.announcement = {
    active: Boolean(active),
    message: message || '',
    type: type || 'info',
    link: link || '',
    updatedAt: Date.now(),
  };
  saveDb();
  addAuditLog('ANNOUNCEMENT_UPDATE', `Updated announcement banner: "${message}" (active: ${active})`, 'SuperAdmin');
  res.json({ success: true, announcement: db.announcement });
});

// 15.14 Maintenance Mode Toggle
app.get('/api/admin/maintenance', requireAdminAuth, (req, res) => {
  res.json(db.maintenance || {});
});

app.post('/api/admin/maintenance', requireAdminAuth, (req, res) => {
  const { active, message } = req.body;
  db.maintenance = {
    active: Boolean(active),
    message: message || '⚡ System undergoing maintenance. Mining continues uninterrupted in background.',
    updatedAt: Date.now(),
  };
  saveDb();
  addAuditLog('MAINTENANCE_TOGGLE', `Maintenance mode set to: ${active}`, 'SuperAdmin');
  res.json({ success: true, maintenance: db.maintenance });
});

// Helper: Enforce that broadcast messages match an authorized pre-approved template or safe admin text
function getApprovedTemplate(templateId, message) {
  if (templateId) {
    const t = PREBUILT_TEMPLATES.find((tpl) => tpl.id === templateId);
    if (t) return t;
  }
  // Fallback: check if exact message matches any authorized pre-approved template
  if (message) {
    const trimmed = String(message).trim();
    const t = PREBUILT_TEMPLATES.find((tpl) => tpl.message.trim() === trimmed);
    if (t) return t;
  }
  return null;
}

// Helper: Reliably resolve broadcast photo URL (strictly respects 'No Photo' / empty string)
function resolveBroadcastPhotoUrl(photoUrl, templatePhotoUrl) {
  if (photoUrl !== undefined && photoUrl !== null) {
    const trimmed = String(photoUrl).trim();
    if (trimmed === '' || trimmed.toLowerCase() === 'none' || trimmed.toLowerCase() === 'null') {
      return ''; // User explicitly selected No Photo — NEVER attach an image!
    }
    return trimmed;
  }
  return templatePhotoUrl ? String(templatePhotoUrl).trim() : '';
}

// 15.15 Broadcast Message (Telegram + In-App)
app.post('/api/admin/broadcast', requireAdminAuth, async (req, res) => {
  const { templateId, title, message, photoUrl, buttons, targetAudience = 'ALL', sendToTelegram = true, setAsBanner, messageEffectId } = req.body;
  
  const approvedTemplate = getApprovedTemplate(templateId, message);
  const rawMsg = (message && String(message).trim()) ? String(message).trim() : (approvedTemplate ? approvedTemplate.message : '');
  const safeMessage = rawMsg ? rawMsg.replaceAll('tesla-mini-app.vercel.app', 'tesla-mining.pages.dev') : '';
  if (!safeMessage) {
    return res.status(400).json({ error: 'Message cannot be empty. Please provide message text or choose a template.' });
  }

  const safeTitle = approvedTemplate?.title || title || 'Instant Broadcast';
  const safePhotoUrl = resolveBroadcastPhotoUrl(photoUrl, approvedTemplate?.photoUrl);
  const rawButtons = buttons && Array.isArray(buttons) && buttons.length > 0 ? buttons : [
    { text: approvedTemplate?.button1Text || approvedTemplate?.buttonText || 'Open App ➔', url: approvedTemplate?.button1Url || approvedTemplate?.buttonUrl || 'https://tesla-mining.pages.dev', isWebApp: true },
    ...(approvedTemplate?.button2Text ? [{ text: approvedTemplate.button2Text, url: approvedTemplate.button2Url || 'https://t.me/TeslaMiningPayouts' }] : [])
  ];
  const safeButtons = rawButtons.map(b => ({
    ...b,
    url: b.url ? String(b.url).replaceAll('tesla-mini-app.vercel.app', 'tesla-mining.pages.dev') : 'https://tesla-mining.pages.dev'
  }));

  const targetIds = await getBroadcastTargetIds(targetAudience);
  const totalAudience = targetIds.length;

  if (setAsBanner) {
    db.announcement = {
      active: true,
      message: safeMessage,
      type: 'promo',
      link: safeButtons?.[0]?.url || '',
      updatedAt: Date.now(),
    };
    saveDb();
  }

  const historyEntry = recordBroadcastHistory({
    title: safeTitle,
    message: safeMessage,
    photoUrl: safePhotoUrl,
    buttons: safeButtons,
    targetAudience,
    sentCount: 0,
    totalCount: totalAudience,
    failedCount: 0,
    status: sendToTelegram ? 'DISPATCHING' : 'COMPLETED',
    adminUser: 'SuperAdmin',
  });

  addAuditLog('BROADCAST_SENT', `Template Broadcast "${safeTitle.slice(0, 40)}" dispatched (${targetAudience}, ${totalAudience} miners)`, 'SuperAdmin');

  // Immediately respond to client to guarantee ZERO timeouts or network errors
  res.json({
    success: true,
    message: `Broadcast initiated using approved template "${safeTitle}"! Transmitting to ${totalAudience} miners in background.`,
    tgResult: { sent: 0, total: totalAudience, failed: 0 },
    historyEntry,
    status: 'DISPATCHING',
  });

  // Execute transmission asynchronously in background
  if (sendToTelegram && totalAudience > 0) {
    (async () => {
      try {
        const tgResult = await broadcastTelegramMessage({
          messageText: safeMessage,
          photoUrl: safePhotoUrl,
          buttons: safeButtons,
          targetAudience,
          targetIds,
          messageEffectId,
          onProgress: (sent, failed, total) => {
            historyEntry.sentCount = sent;
            historyEntry.failedCount = failed;
            historyEntry.totalCount = total;
            if ((sent + failed) % 500 === 0) {
              saveDb();
            }
          },
        });
        historyEntry.sentCount = tgResult.sent || 0;
        historyEntry.failedCount = tgResult.failed || 0;
        historyEntry.totalCount = tgResult.total || totalAudience;
        historyEntry.status = 'COMPLETED';
        saveDb();
      } catch (err) {
        console.error('[Broadcast] Background dispatch failed:', err);
        historyEntry.status = 'FAILED';
        saveDb();
      }
    })();
  }
});

// 15.15.1 Send Test Broadcast to Specific Admin Telegram ID
app.post('/api/admin/broadcast/test', requireAdminAuth, async (req, res) => {
  const { templateId, message, photoUrl, buttons, testChatId, messageEffectId } = req.body;
  if (!testChatId) {
    return res.status(400).json({ error: 'Please provide your Telegram ID for the test send' });
  }

  const approvedTemplate = getApprovedTemplate(templateId, message);
  const safeMessage = (message && String(message).trim()) ? String(message).trim() : (approvedTemplate ? approvedTemplate.message : '');
  if (!safeMessage) {
    return res.status(400).json({ error: 'Message cannot be empty' });
  }

  const safePhotoUrl = resolveBroadcastPhotoUrl(photoUrl, approvedTemplate?.photoUrl);
  const safeButtons = buttons && Array.isArray(buttons) && buttons.length > 0 ? buttons : [
    { text: approvedTemplate?.button1Text || approvedTemplate?.buttonText || 'Open App ➔', url: approvedTemplate?.button1Url || approvedTemplate?.buttonUrl || 'https://tesla-mining.pages.dev', isWebApp: true }
  ];

  const tgResult = await broadcastTelegramMessage({
    messageText: safeMessage,
    photoUrl: safePhotoUrl,
    buttons: safeButtons,
    targetAudience: 'TEST_SINGLE',
    testChatId: String(testChatId).trim(),
    messageEffectId,
  });

  if (tgResult.sent > 0) {
    return res.json({ success: true, message: `Test message delivered successfully to Telegram ID ${testChatId}!`, tgResult });
  } else {
    return res.status(400).json({ error: `Could not send test to Telegram ID ${testChatId}. Make sure you have clicked /start in @teslaFarmbot first!`, tgResult });
  }
});

// Emergency Broadcast Abort & Kill Switch
app.post('/api/admin/broadcast/abort', requireAdminAuth, (req, res) => {
  const stopped = stopAllActiveBroadcasts();
  addAuditLog('BROADCAST_ABORTED', 'Emergency kill switch triggered by SuperAdmin to halt all broadcasts', 'SuperAdmin');
  res.json({ success: true, stopped, message: stopped ? 'Active broadcast killed immediately.' : 'No broadcast was actively running.' });
});

// 15.15.2 Scheduled Broadcasts: List, Create, Cancel, Delete, Trigger Now
app.get('/api/admin/broadcast/scheduled', requireAdminAuth, (req, res) => {
  res.json({
    success: true,
    scheduled: db.scheduledBroadcasts || [],
  });
});

app.post('/api/admin/broadcast/schedule', requireAdminAuth, (req, res) => {
  const { templateId, title, message, photoUrl, buttons, targetAudience = 'ALL', scheduledFor, recurrence = 'NONE' } = req.body;
  const approvedTemplate = getApprovedTemplate(templateId, message);
  const safeMessage = (message && String(message).trim()) ? String(message).trim() : (approvedTemplate ? approvedTemplate.message : '');
  if (!safeMessage) {
    return res.status(400).json({ error: 'Message cannot be empty' });
  }

  const safeTitle = approvedTemplate?.title || title || 'Scheduled Broadcast';
  const safePhotoUrl = resolveBroadcastPhotoUrl(photoUrl, approvedTemplate?.photoUrl);
  const safeButtons = buttons && Array.isArray(buttons) && buttons.length > 0 ? buttons : [
    { text: approvedTemplate?.button1Text || approvedTemplate?.buttonText || 'Open App ➔', url: approvedTemplate?.button1Url || approvedTemplate?.buttonUrl || 'https://tesla-mining.pages.dev', isWebApp: true }
  ];

  const scheduleTime = Number(scheduledFor);
  if (!scheduleTime || isNaN(scheduleTime)) {
    return res.status(400).json({ error: 'Invalid scheduled timestamp' });
  }

  const job = addScheduledBroadcast({
    title: safeTitle,
    message: safeMessage,
    photoUrl: safePhotoUrl,
    buttons: safeButtons,
    targetAudience,
    scheduledFor: scheduleTime,
    recurrence,
    adminUser: 'SuperAdmin',
  });

  addAuditLog('BROADCAST_SCHEDULED', `Scheduled broadcast "${job.title}" set for ${new Date(scheduleTime).toLocaleString()} (Recurrence: ${recurrence})`, 'SuperAdmin');
  res.json({ success: true, message: 'Automated broadcast scheduled successfully!', job });
});

app.post('/api/admin/broadcast/scheduled/:id/cancel', requireAdminAuth, (req, res) => {
  const ok = cancelScheduledBroadcast(req.params.id);
  if (ok) {
    addAuditLog('BROADCAST_CANCELLED', `Cancelled scheduled broadcast ${req.params.id}`, 'SuperAdmin');
    return res.json({ success: true, message: 'Scheduled broadcast cancelled' });
  }
  res.status(404).json({ error: 'Scheduled broadcast not found' });
});

app.delete('/api/admin/broadcast/scheduled/:id', requireAdminAuth, (req, res) => {
  const ok = deleteScheduledBroadcast(req.params.id);
  if (ok) {
    return res.json({ success: true, message: 'Scheduled broadcast deleted' });
  }
  res.status(404).json({ error: 'Scheduled broadcast not found' });
});

app.post('/api/admin/broadcast/scheduled/:id/trigger', requireAdminAuth, async (req, res) => {
  const job = (db.scheduledBroadcasts || []).find(j => j.id === req.params.id);
  if (!job) {
    return res.status(404).json({ error: 'Scheduled broadcast not found' });
  }

  job.status = 'SENDING';
  const tgResult = await broadcastTelegramMessage({
    messageText: job.message,
    photoUrl: job.photoUrl,
    buttons: job.buttons,
    targetAudience: job.targetAudience,
  });

  job.totalSent = tgResult.sent || 0;
  job.totalTargeted = tgResult.total || 0;
  job.lastExecutedAt = Date.now();
  job.status = job.recurrence === 'NONE' ? 'SENT' : 'PENDING';
  saveDb();

  recordBroadcastHistory({
    title: `[Triggered] ${job.title}`,
    message: job.message,
    photoUrl: job.photoUrl,
    buttons: job.buttons,
    targetAudience: job.targetAudience,
    sentCount: tgResult.sent || 0,
    totalCount: tgResult.total || 0,
    failedCount: tgResult.failed || 0,
    adminUser: 'SuperAdmin',
  });

  res.json({ success: true, message: `Broadcast triggered immediately! (${tgResult.sent}/${tgResult.total} sent)`, tgResult });
});

app.get('/api/admin/broadcast/history', requireAdminAuth, (req, res) => {
  res.json({
    success: true,
    history: db.broadcastHistory || [],
  });
});

// 15.15.3 Global Airdrop / Power Drop
app.post('/api/admin/airdrop-global', requireAdminAuth, (req, res) => {
  const { type, amount, targetAudience = 'ALL', sendAnnouncement = false, announcementNote } = req.body;
  const result = executeGlobalAirdrop({ type, amount, targetAudience, adminUser: 'SuperAdmin' });

  if (sendAnnouncement && result.affectedCount > 0) {
    const note = announcementNote || `⚡ Surprise Global Airdrop: +${amount} ${type} credited to your Tesla Miner!`;
    broadcastTelegramMessage({
      messageText: `🎁 <b>TESLA MINING SURPRISE DROP!</b>\n\n${note}\n\n⚡ <i>Log into your miner to view updated balances!</i>`,
      buttons: [{ text: '⚡ Open Miner App', url: BOT_CONFIG.webAppUrl }],
      targetAudience,
    }).catch(e => console.warn('Airdrop notification broadcast warning:', e));
  }

  res.json({
    success: true,
    message: `Successfully airdropped ${amount} ${type} to ${result.affectedCount} miners!`,
    ...result,
  });
});

// 15.16 Global Mining Harvest
app.post('/api/admin/harvest-all', requireAdminAuth, (req, res) => {
  const result = harvestAll('SuperAdmin');
  res.json({ success: true, message: `Global harvest executed for ${result.count} active miners`, ...result });
});

// 15.17 Audit Logs
app.get('/api/admin/audit-logs', requireAdminAuth, (req, res) => {
  res.json(db.auditLogs || []);
});

// 15.19 PAYOUTS CHANNEL AUTO-MIRROR (LIVE TELEGRAM PROOFS SCRAPER & DISPATCHER)
let isMirroringRunning = false;

/**
 * Supabase-backed dedup: Check if a mirror post was already sent by another container.
 */
async function wasMirrorPostAlreadySent(postFormattedId) {
  if (!isSupabaseConfigured()) return false;
  try {
    const lockKey = `mirror_post_${postFormattedId}`;
    const { data } = await supabase
      .from('tasks').select('type').eq('id', lockKey)
      .maybeSingle();
    return Boolean(data && data.type);
  } catch (_) { return false; }
}

/**
 * Mark a mirror post as sent in Supabase (cross-instance dedup).
 */
async function markMirrorPostSent(postFormattedId) {
  if (!isSupabaseConfigured()) return;
  try {
    const lockKey = `mirror_post_${postFormattedId}`;
    await supabase
      .from('tasks')
      .upsert({
        id: lockKey,
        title: 'MIRROR_POST_LOCK',
        reward: '0',
        type: JSON.stringify({ sentAt: Date.now() }),
        target: 0
      }, { onConflict: 'id' });
  } catch (_) {}
}

/**
 * Sync autoMirror config to Supabase (persists across container restarts).
 */
async function syncAutoMirrorConfigToSupabase(config) {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase
      .from('tasks')
      .upsert({
        id: 'autoMirrorState',
        title: 'AUTO_MIRROR_STATE',
        reward: '0',
        type: JSON.stringify({
          lastPostId: config.lastPostId,
          mirroredPostIds: (config.mirroredPostIds || []).slice(-200),
          lastSent: config.lastSent,
          totalMirrored: config.totalMirrored || 0,
          updatedAt: Date.now(),
        }),
        target: 0
      }, { onConflict: 'id' });
  } catch (_) {}
}

/**
 * Load autoMirror state from Supabase on boot.
 */
async function loadAutoMirrorStateFromSupabase(config) {
  if (!isSupabaseConfigured()) return config;
  try {
    const { data } = await supabase
      .from('tasks').select('type').eq('id', 'autoMirrorState')
      .maybeSingle();
    if (data && data.type) {
      const state = typeof data.type === 'string' ? JSON.parse(data.type) : data.type;
      const localNum = parseInt((config.lastPostId || '#0').replace('#', ''), 10) || 0;
      const remoteNum = parseInt((state.lastPostId || '#0').replace('#', ''), 10) || 0;
      if (remoteNum > localNum) config.lastPostId = state.lastPostId;
      const mergedIds = new Set([...(config.mirroredPostIds || []), ...(state.mirroredPostIds || [])]);
      config.mirroredPostIds = [...mergedIds].slice(-200);
      if (state.totalMirrored && (!config.totalMirrored || state.totalMirrored > config.totalMirrored)) {
        config.totalMirrored = state.totalMirrored;
      }
      console.log(`[AutoMirror] Loaded Supabase state: lastPostId=${config.lastPostId}, mirroredIds=${config.mirroredPostIds.length}`);
    }
  } catch (_) {}
  return config;
}

const PAYOUT_PROOF_BANNER_URL = 'https://tesla-mining.pages.dev/assets/promos/verified_payout_banner.jpg';
const PAYOUT_MINI_APP_URL = 'https://t.me/teslaFarmbot?startapp=6446145632';

function detectPayoutChain(amount, txUrl) {
  const url = String(txUrl || '').toLowerCase();
  const amt = String(amount || '').toUpperCase();

  if (url.includes('tronscan.org')) {
    return { network: 'TRON (TRC-20)', explorerName: 'TronScan' };
  }
  if (url.includes('tonscan.org') || url.includes('tonviewer.com') || url.includes('toncx.com')) {
    return { network: 'TON Network', explorerName: url.includes('tonviewer') ? 'Tonviewer' : 'TonScan' };
  }
  if (url.includes('bscscan.com')) {
    return { network: 'BSC (BEP-20)', explorerName: 'BscScan' };
  }
  if (url.includes('etherscan.io')) {
    return { network: 'Ethereum (ERC-20)', explorerName: 'Etherscan' };
  }
  if (url.includes('solscan.io')) {
    return { network: 'Solana', explorerName: 'Solscan' };
  }
  if (url.includes('basescan.org')) {
    return { network: 'Base', explorerName: 'BaseScan' };
  }
  if (url.includes('polygonscan.com')) {
    return { network: 'Polygon', explorerName: 'PolygonScan' };
  }
  if (url.includes('arbiscan.io')) {
    return { network: 'Arbitrum', explorerName: 'ArbiScan' };
  }

  if (/\bTRX\b/.test(amt)) return { network: 'TRON (TRC-20)', explorerName: 'TronScan' };
  if (/\bTON\b/.test(amt)) return { network: 'TON Network', explorerName: 'TonScan' };
  if (/\bBNB\b/.test(amt)) return { network: 'BSC (BEP-20)', explorerName: 'BscScan' };
  if (/\bSOL\b/.test(amt)) return { network: 'Solana', explorerName: 'Solscan' };
  if (/\bETH\b/.test(amt)) return { network: 'Ethereum (ERC-20)', explorerName: 'Etherscan' };
  return { network: 'On-Chain', explorerName: 'Explorer' };
}

function buildPayoutProofPost(amount, usdVal, txIdFormatted) {
  const txHrefMatch = String(txIdFormatted || '').match(/href="([^"]+)"/i);
  const txUrl = txHrefMatch ? txHrefMatch[1] : null;
  const cleanUsd = String(usdVal || '').trim().replace(/^≈\s*/, '');
  const { network, explorerName } = detectPayoutChain(amount, txUrl);

  const message =
`✅ <b>Withdrawal Confirmed</b>

<b>Amount:</b> <code>${amount}</code>${cleanUsd ? ` (≈ ${cleanUsd})` : ''}
<b>Network:</b> <code>${network}</code>
<b>TX Hash:</b> ${txIdFormatted}`;

  const row = [];
  if (txUrl) {
    row.push({ text: `✅ Verify on ${explorerName}`, url: txUrl });
  }
  row.push({ text: '⚡ Start Mining', url: PAYOUT_MINI_APP_URL });

  return { message, buttons: [row], network, explorerName, txUrl };
}

export async function mirrorLatestPayoutProof(force = false) {
  if (isMirroringRunning && !force) {
    return { success: false, reason: 'Auto-Mirror already in progress' };
  }
  isMirroringRunning = true;
  try {
    const config = db.settings?.autoMirror || {
      enabled: true,
      sourceChannel: 'https://t.me/OilPumpWithdrawals',
      targetChannel: '@TeslaMiningPayouts',
      autoCheck: true,
    };
    if (!config.enabled && !force) return { success: false, reason: 'Auto-Mirror is disabled' };

    // Load persisted state from Supabase (survives container restarts)
    await loadAutoMirrorStateFromSupabase(config);

    let rawSource = (config.sourceChannel || 'https://t.me/OilPumpWithdrawals').trim();
    // Normalize source url to always include /s/ web preview format
    let sourceUrl = rawSource;
    if (sourceUrl.startsWith('@')) {
      sourceUrl = `https://t.me/s/${sourceUrl.slice(1)}`;
    } else if (sourceUrl.startsWith('https://t.me/') && !sourceUrl.includes('/s/')) {
      sourceUrl = sourceUrl.replace('https://t.me/', 'https://t.me/s/');
    } else if (!sourceUrl.startsWith('http')) {
      sourceUrl = `https://t.me/s/${sourceUrl}`;
    }

    const targetChannel = (config.targetChannel || '@TeslaMiningPayouts').trim();

    // Cache-busting URL parameter and headers to bypass CDN edge caching and fetch immediately
    const cacheBuster = `${sourceUrl}${sourceUrl.includes('?') ? '&' : '?'}t=${Date.now()}`;
    const res = await fetch(cacheBuster, {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
      }
    });
    if (!res.ok) return { success: false, reason: `Failed to fetch source channel: HTTP ${res.status}` };

    const html = await res.text();
    const postMatches = html.match(/data-post="([^"]+)"/g);
    if (!postMatches || postMatches.length === 0) {
      return { success: false, reason: 'No messages found in source channel' };
    }

    const widgetRegex = /<div class="tgme_widget_message_wrap[\s\S]*?(?=<div class="tgme_widget_message_wrap|$)/g;
    const rawPosts = html.match(widgetRegex) || [];

    // Parse all valid withdrawal posts in the page
    const parsedPosts = [];
    for (const wrap of rawPosts) {
      const pMatch = wrap.match(/data-post="([^"]+)"/);
      const textMatch = wrap.match(/<div class="tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>/);
      if (!pMatch || !textMatch) continue;

      const pId = pMatch[1];
      const pNum = parseInt(pId.split('/')[1] || pId, 10);
      if (!pNum || isNaN(pNum)) continue;

      const mHtml = textMatch[1];
      const cleanText = mHtml
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/&#036;/g, '$')
        .replace(/<i class="emoji"[^>]*><b>([^<]*)<\/b><\/i>/g, '$1')
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .trim();

      const txLinkMatch = mHtml.match(/TxId:[\s\S]*?<a\s+[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
      const amMatch = mHtml.match(/Amount:\s*([^\n<]+)/i) || cleanText.match(/Amount:\s*([^\n]+)/i);
      const uMatch = mHtml.match(/In USD:\s*([^\n<]+)/i) || cleanText.match(/In USD:\s*([^\n]+)/i);

      let txFormatted = '';
      if (txLinkMatch) {
        txFormatted = `<a href="${txLinkMatch[1]}">${txLinkMatch[2].replace(/<[^>]+>/g, '').trim()}</a>`;
      } else {
        const txHrefMatch = mHtml.match(/href="([^"]*(?:scan|transaction|tx)[^"]*)"/i);
        const txTextMatch = cleanText.match(/TxId:\s*([^\n]+)/i);
        if (txHrefMatch && txTextMatch) {
          txFormatted = `<a href="${txHrefMatch[1]}">${txTextMatch[1].trim()}</a>`;
        } else {
          txFormatted = txTextMatch ? txTextMatch[1].trim() : '';
        }
      }

      parsedPosts.push({
        num: pNum,
        formattedId: `#${pNum}`,
        amount: amMatch ? amMatch[1].trim() : '2.012467 USDT',
        usdVal: uMatch ? uMatch[1].trim() : '$2.02',
        txIdFormatted: txFormatted,
      });
    }

    if (parsedPosts.length === 0) {
      return { success: false, reason: 'No valid payout proof posts found' };
    }

    // Sort ascending by post number
    parsedPosts.sort((a, b) => a.num - b.num);

    const maxPostOnPage = parsedPosts[parsedPosts.length - 1].num;
    const lastSeenNum = parseInt((config.lastPostId || '#0').replace('#', ''), 10) || 0;
    if (!config.mirroredPostIds) config.mirroredPostIds = [];

    // CRITICAL: If lastSeenNum is 0 or less than 1321 (or on uninitialized startup):
    // NEVER EVER send historical / old posts!
    // Initialize the baseline checkpoint immediately to the current latest post on the page (or at least #1321),
    // and wait ONLY for future posts that Oil Pump publishes!
    if (lastSeenNum === 0 || !config.lastPostId) {
      const baseline = Math.max(maxPostOnPage, 1321);
      console.log(`[AutoMirror] Fresh baseline established at post #${baseline}. Historical posts will NOT be sent. Only future posts will be mirrored.`);
      config.lastPostId = `#${baseline}`;
      for (const p of parsedPosts) {
        if (!config.mirroredPostIds.includes(p.formattedId)) {
          config.mirroredPostIds.push(p.formattedId);
        }
      }
      config.lastChecked = new Date().toLocaleTimeString();
      config.status = 'Running (Active Watcher)';
      if (!db.settings) db.settings = {};
      db.settings.autoMirror = config;
      saveDb();
      return { success: true, mirrored: false, message: `Initialized baseline to #${baseline}. Waiting for future posts.`, lastPostId: config.lastPostId };
    }

    // Filter posts that are STRICTLY newer than lastSeenNum AND not already mirrored
    let newPosts = parsedPosts.filter(p => p.num > lastSeenNum && !config.mirroredPostIds.includes(p.formattedId));

    // If force is true and no newer posts, take the latest single post only for explicit manual test
    if (newPosts.length === 0 && force) {
      newPosts = [parsedPosts[parsedPosts.length - 1]];
    }

    if (newPosts.length === 0) {
      if (maxPostOnPage > lastSeenNum) {
        config.lastPostId = `#${maxPostOnPage}`;
      }
      config.lastChecked = new Date().toLocaleTimeString();
      if (!db.settings) db.settings = {};
      db.settings.autoMirror = config;
      saveDb();
      return { success: true, mirrored: false, message: 'Already up to date', lastPostId: config.lastPostId };
    }

    // Advance lastSeen checkpoint immediately to the highest post seen so far
    const maxNumInBatch = Math.max(...newPosts.map(p => p.num), lastSeenNum);
    config.lastPostId = `#${maxNumInBatch}`;
    if (!db.settings) db.settings = {};
    db.settings.autoMirror = config;
    saveDb();

    // Mirror only genuinely new future posts (at most the single newest post)
    const postsToMirror = newPosts.slice(-1);
    let lastMirrored = null;

    for (const post of postsToMirror) {
      if (config.mirroredPostIds.includes(post.formattedId) && !force) {
        continue;
      }

      const { message, buttons } = buildPayoutProofPost(post.amount, post.usdVal, post.txIdFormatted);

      // CRITICAL: Cross-instance Supabase deduplication check
      const alreadyMirrored = await wasMirrorPostAlreadySent(post.formattedId);
      if (alreadyMirrored && !force) {
        console.log(`[AutoMirror] Skipped ${post.formattedId} — already sent by another instance`);
        if (!config.mirroredPostIds.includes(post.formattedId)) config.mirroredPostIds.push(post.formattedId);
        continue;
      }

      // Mark in Supabase BEFORE sending to block other containers
      await markMirrorPostSent(post.formattedId);

      const sendRes = await sendChannelPost(targetChannel, message, buttons, PAYOUT_PROOF_BANNER_URL);
      if (sendRes && sendRes.ok) {
        lastMirrored = post;
        if (!config.mirroredPostIds.includes(post.formattedId)) {
          config.mirroredPostIds.push(post.formattedId);
        }
        if (config.mirroredPostIds.length > 200) {
          config.mirroredPostIds = config.mirroredPostIds.slice(-200);
        }
        config.lastPostId = `#${Math.max(parseInt(config.lastPostId.replace('#', ''), 10) || 0, post.num)}`;
        config.lastSent = new Date().toLocaleString();
        config.totalMirrored = (config.totalMirrored || 0) + 1;
        if (!db.settings) db.settings = {};
        db.settings.autoMirror = config;
        saveDb();
        addAuditLog('AUTO_MIRROR', `Mirrored payout proof ${post.formattedId} to ${targetChannel} (${post.amount})`, 'AutoMirror');
        await syncAutoMirrorConfigToSupabase(config);
        // Slight pause between sends
        await new Promise(r => setTimeout(r, 1200));
      }
    }

    config.lastChecked = new Date().toLocaleTimeString();
    config.status = 'Running (Active Watcher)';
    if (!db.settings) db.settings = {};
    db.settings.autoMirror = config;
    saveDb();

    return {
      success: true,
      mirrored: Boolean(lastMirrored),
      lastPostId: config.lastPostId,
      amount: lastMirrored?.amount,
      targetChannel,
      lastChecked: config.lastChecked,
      lastSent: config.lastSent,
    };
  } catch (err) {
    console.error('[AutoMirror] Error mirroring proof:', err.message);
    return { success: false, error: err.message };
  } finally {
    isMirroringRunning = false;
  }
}

app.get('/api/admin/auto-mirror', requireAdminAuth, (req, res) => {
  const config = db.settings?.autoMirror || {
    enabled: true,
    sourceChannel: 'https://t.me/OilPumpWithdrawals',
    targetChannel: '@TeslaMiningPayouts',
    autoCheck: true,
    lastPostId: '#1225',
    lastChecked: new Date().toLocaleTimeString(),
    status: 'Running (Active Watcher)',
    totalMirrored: 0,
    lastSent: null,
  };
  res.json(config);
});

app.post('/api/admin/auto-mirror', requireAdminAuth, (req, res) => {
  const current = db.settings?.autoMirror || {};
  const updated = {
    ...current,
    ...req.body,
    updatedAt: Date.now(),
  };
  if (!db.settings) db.settings = {};
  db.settings.autoMirror = updated;
  saveDb();
  addAuditLog('AUTO_MIRROR_SETTINGS', `Updated Auto-Mirror settings (Enabled: ${updated.enabled}, Target: ${updated.targetChannel})`, 'SuperAdmin');
  res.json({ success: true, config: updated, message: 'Auto-Mirror settings saved successfully!' });
});

app.post('/api/admin/auto-mirror/sync', requireAdminAuth, async (req, res) => {
  const result = await mirrorLatestPayoutProof(true);
  res.json(result);
});

app.post('/api/admin/auto-mirror/test-post', requireAdminAuth, async (req, res) => {
  const targetChannel = req.body?.targetChannel || db.settings?.autoMirror?.targetChannel || '@TeslaMiningPayouts';

  // Fetch the latest live payout proof from source channel so test post uses exact live TxId
  let liveAmount = '1.111363 USDT';
  let liveUsd = '$1.12';
  let liveTxFormatted = '<a href="https://bscscan.com/tx/0x4b8651ecb76b0503ec82ddb2f676aaf54ca26dabb9a6277f0a7588748164c2b7">0x4b8 ... 4c2b7</a>';

  try {
    const srcRes = await fetch('https://t.me/s/OilPumpWithdrawals');
    if (srcRes.ok) {
      const srcHtml = await srcRes.text();
      const widgetRegex = /<div class="tgme_widget_message_wrap[\s\S]*?(?=<div class="tgme_widget_message_wrap|$)/g;
      const wraps = srcHtml.match(widgetRegex) || [];
      for (let i = wraps.length - 1; i >= 0; i--) {
        const textMatch = wraps[i].match(/<div class="tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>/);
        if (textMatch) {
          const mHtml = textMatch[1];
          const txMatch = mHtml.match(/TxId:[\s\S]*?<a\s+[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
          const amMatch = mHtml.match(/Amount:\s*([^\n<]+)/i);
          const uMatch = mHtml.match(/In USD:\s*([^\n<]+)/i);
          if (txMatch) {
            liveTxFormatted = `<a href="${txMatch[1]}">${txMatch[2].replace(/<[^>]+>/g, '').trim()}</a>`;
            if (amMatch) liveAmount = amMatch[1].trim();
            if (uMatch) liveUsd = uMatch[1].trim().replace('&#036;', '$');
            break;
          }
        }
      }
    }
  } catch (e) {
    // fallback to default
  }

  const { message: testMsg, buttons } = buildPayoutProofPost(liveAmount, liveUsd, liveTxFormatted);

  const sendRes = await sendChannelPost(targetChannel, testMsg, buttons, PAYOUT_PROOF_BANNER_URL);
  if (sendRes && sendRes.ok) {
    if (!db.settings) db.settings = {};
    if (!db.settings.autoMirror) db.settings.autoMirror = {};
    db.settings.autoMirror.lastSent = new Date().toLocaleString();
    db.settings.autoMirror.lastChecked = new Date().toLocaleTimeString();
    saveDb();
    addAuditLog('AUTO_MIRROR_TEST', `Dispatched test payout proof to ${targetChannel}`, 'SuperAdmin');
    res.json({ success: true, message: `Test payout proof dispatched to ${targetChannel}!`, sendRes });
  } else {
    res.status(400).json({
      success: false,
      error: sendRes?.error || `Failed to post to ${targetChannel}. Make sure your Telegram bot is added as an Admin in the channel with Post Messages permission!`,
      sendRes,
    });
  }
});

// 15.19 Custom Campaign Tracking Links Suite
app.get('/api/admin/campaigns', requireAdminAuth, (req, res) => {
  if (!db.campaigns) db.campaigns = [];

  const enriched = db.campaigns.map(camp => {
    const slug = String(camp.slug || '').trim().toLowerCase();
    const joinedUsers = Object.values(db.users || {}).filter(u => {
      const uCamp = String(u.campaignId || u.campaign || '').trim().toLowerCase();
      const uRef = String(u.referredBy || '').trim().toLowerCase();
      return uCamp === slug || uCamp === `c_${slug}` || uRef === `c_${slug}` || uRef === slug;
    });

    const joinedMiners = joinedUsers.length;
    const activeMiners = joinedUsers.filter(u => Boolean(u.isAgentActive || (u.agentStartedAt && u.agentStartedAt > 0) || (u.power && u.power > 100))).length;
    const depositorsCount = joinedUsers.filter(u => (u.totalDepositedUsd || 0) > 0).length;
    const totalDepositedUsd = joinedUsers.reduce((sum, u) => sum + (u.totalDepositedUsd || 0), 0);

    return {
      ...camp,
      joinedMiners,
      activeMiners,
      depositorsCount,
      totalDepositedUsd: Number(totalDepositedUsd.toFixed(2)),
      botLink: `https://t.me/teslaFarmbot?start=c_${camp.slug}`,
      appLink: `https://t.me/teslaFarmbot/app?startapp=c_${camp.slug}`,
    };
  });

  enriched.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  res.json(enriched);
});

app.post('/api/admin/campaigns', requireAdminAuth, (req, res) => {
  const { name, slug, note } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Campaign name is required' });
  }

  if (!db.campaigns) db.campaigns = [];

  // Generate clean slug from name if not provided
  let cleanSlug = String(slug || name)
    .trim()
    .toLowerCase()
    .replace(/^c_/i, '')
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 32);

  if (!cleanSlug) {
    cleanSlug = `camp_${Date.now().toString(36)}`;
  }

  // Ensure unique slug
  if (db.campaigns.some(c => c.slug.toLowerCase() === cleanSlug.toLowerCase())) {
    cleanSlug = `${cleanSlug}_${Math.random().toString(36).substring(2, 5)}`;
  }

  const newCampaign = {
    id: `camp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    name: name.trim(),
    slug: cleanSlug,
    note: note ? note.trim() : '',
    createdAt: Date.now(),
    clicks: 0,
  };

  db.campaigns.push(newCampaign);
  saveDb();
  syncCampaignToSupabase(newCampaign);
  addAuditLog('CAMPAIGN_CREATE', `Created campaign tracking link "${newCampaign.name}" (slug: c_${newCampaign.slug})`, 'SuperAdmin');

  res.json({
    success: true,
    message: `Campaign "${newCampaign.name}" created!`,
    campaign: {
      ...newCampaign,
      joinedMiners: 0,
      activeMiners: 0,
      depositorsCount: 0,
      totalDepositedUsd: 0,
      botLink: `https://t.me/teslaFarmbot?start=c_${newCampaign.slug}`,
      appLink: `https://t.me/teslaFarmbot/app?startapp=c_${newCampaign.slug}`,
    },
  });
});

app.delete('/api/admin/campaigns/:id', requireAdminAuth, (req, res) => {
  const { id } = req.params;
  if (!db.campaigns) db.campaigns = [];
  const idx = db.campaigns.findIndex(c => c.id === id || c.slug === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Campaign tracking link not found' });
  }
  const [deleted] = db.campaigns.splice(idx, 1);
  saveDb();
  deleteCampaignFromSupabase(deleted.id);
  addAuditLog('CAMPAIGN_DELETE', `Deleted campaign tracking link "${deleted.name}" (${deleted.slug})`, 'SuperAdmin');
  res.json({ success: true, message: `Campaign "${deleted.name}" deleted` });
});

// 15.18 Database Backup Export & Manual Snapshot
app.get('/api/admin/db/export', requireAdminAuth, (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', `attachment; filename=tesla_mining_backup_${Date.now()}.json`);
  res.send(JSON.stringify(db, null, 2));
});

app.post('/api/admin/db/backup', requireAdminAuth, async (req, res) => {
  const backupPath = await createAutomatedBackup('manual');
  if (!backupPath) {
    return res.status(500).json({ success: false, error: 'Failed to create backup' });
  }
  return res.json({
    success: true,
    message: 'Database backup snapshot saved!',
    userCount: Object.keys(db.users || {}).length,
  });
});

app.post('/api/admin/test-session-alert', requireAdminAuth, async (req, res) => {
  const { telegramId } = req.body;
  const targetId = telegramId || BOT_CONFIG.adminId || '6446145632';
  try {
    const tgRes = await sendSessionExpiryAlertToUser(targetId);
    return res.json({ success: !!tgRes?.ok, result: tgRes });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ============================================================================
// 16. INDEPENDENT REFERRAL RUSH CAMPAIGN API SUITE
// ============================================================================

// Ensure campaign store is initialized on startup
ensureCampaignInitialized();

// 16.1 Public Campaign Summary & User Progress
app.get('/api/referral-campaign/:telegramId', async (req, res) => {
  try {
    const { telegramId } = req.params;
    if (!telegramId) return res.status(400).json({ error: 'telegramId required' });
    await ensureUser(telegramId);
    const summary = getCampaignPublicSummary(telegramId);
    return res.json(summary);
  } catch (e) {
    console.error('[ReferralRush] Error getting summary:', e);
    return res.status(500).json({ error: 'Failed to load Referral Rush campaign' });
  }
});

// 16.2 Explicit Referral Join Registration (if invoked directly)
app.post('/api/referral-campaign/join', async (req, res) => {
  try {
    const { referrerId, referredId, source } = req.body;
    if (!referrerId || !referredId) {
      return res.status(400).json({ error: 'referrerId and referredId are required' });
    }
    const user = await ensureUser(referredId);
    const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';
    const result = registerCampaignReferral({
      referrerId,
      referredId,
      source: source || 'api_join',
      ip: clientIp,
      userAgent,
      referredUser: user,
    });
    return res.json(result);
  } catch (e) {
    console.error('[ReferralRush] Error joining:', e);
    return res.status(500).json({ error: 'Failed to register campaign referral' });
  }
});

// 16.3 Submit Milestone Reward Claim (Creates Pending Review Payout Request)
app.post('/api/referral-campaign/claim', async (req, res) => {
  try {
    const { telegramId, milestoneId, payoutMethod, walletAddress } = req.body;
    const result = submitMilestoneClaim({
      telegramId,
      milestoneId,
      payoutMethod,
      walletAddress,
    });
    if (!result.success) {
      return res.status(result.statusCode || 400).json(result);
    }
    if (result.payout) {
      sendAdminCampaignClaimNotification({
        payoutId: result.payout.id,
        userId: result.payout.userId,
        username: result.payout.username,
        milestoneTarget: result.payout.milestoneTarget,
        validReferralsCount: result.payout.validReferralsCount,
        rewardGram: result.payout.rewardGram,
        payoutMethod: result.payout.payoutMethod,
        walletAddress: result.payout.walletAddress,
        submittedAt: result.payout.submittedAt,
      }).catch(() => {});
    }
    return res.json(result);
  } catch (e) {
    console.error('[ReferralRush] Claim error:', e);
    return res.status(500).json({ success: false, error: 'Failed to process milestone claim' });
  }
});

// 16.4 Admin: Campaign Overview & Advanced Analytics
app.get('/api/admin/referral-campaign/overview', requireAdminAuth, (req, res) => {
  return res.json(getAdminCampaignOverview());
});

// 16.5 Admin: Payout Requests Queue (Paginated + Filtered)
app.get('/api/admin/referral-campaign/payouts', requireAdminAuth, (req, res) => {
  const { status = 'ALL', search = '', page = '1', limit = '25' } = req.query;
  return res.json(getAdminCampaignPayouts({
    status: String(status),
    search: String(search),
    page: parseInt(String(page), 10) || 1,
    limit: Math.min(100, parseInt(String(limit), 10) || 25),
  }));
});

// 16.6 Admin: Payout Request Action (APPROVE | REJECT | MARK_PAID)
app.post('/api/admin/referral-campaign/payouts/action', requireAdminAuth, (req, res) => {
  const { payoutId, action, adminNote, txHash } = req.body;
  const result = processAdminPayoutAction({
    payoutId,
    action,
    adminNote,
    txHash,
    adminUser: 'Master Admin',
  });
  if (!result.success) {
    return res.status(result.statusCode || 400).json(result);
  }
  return res.json(result);
});

// 16.7 Admin: Referral Verification List (Paginated + Task Details)
app.get('/api/admin/referral-campaign/referrals', requireAdminAuth, (req, res) => {
  const { status = 'ALL', search = '', page = '1', limit = '25' } = req.query;
  return res.json(getAdminCampaignReferrals({
    status: String(status),
    search: String(search),
    page: parseInt(String(page), 10) || 1,
    limit: Math.min(100, parseInt(String(limit), 10) || 25),
  }));
});

// 16.8 Admin: Manual Referral Status Override (VALID | REJECTED)
app.post('/api/admin/referral-campaign/referrals/override', requireAdminAuth, (req, res) => {
  const { referralId, status, reason } = req.body;
  const result = overrideAdminReferralStatus({
    referralId,
    status,
    reason,
    adminUser: 'Master Admin',
  });
  if (!result.success) {
    return res.status(result.statusCode || 400).json(result);
  }
  return res.json(result);
});

// 16.8b Admin: Credit verified referrals for a user (e.g., restoration)
app.post('/api/admin/referral-campaign/referrals/credit-qualified', requireAdminAuth, (req, res) => {
  const { referrerId, count } = req.body;
  const result = adminCreditQualifiedReferrals({
    referrerId,
    count: Number(count) || 5,
    adminUser: 'Master Admin',
  });
  if (!result.success) {
    return res.status(400).json(result);
  }
  return res.json(result);
});

// 16.9 Admin: Update Campaign Configuration
app.post('/api/admin/referral-campaign/config', requireAdminAuth, (req, res) => {
  const result = updateAdminCampaignConfig(req.body || {}, 'Master Admin');
  return res.json(result);
});

// 16.10 Admin: Manage Milestones (ADD | UPDATE | DELETE)
app.post('/api/admin/referral-campaign/milestones', requireAdminAuth, (req, res) => {
  const { action, milestone } = req.body;
  const result = manageAdminMilestone({ action, milestone, adminUser: 'Master Admin' });
  if (!result.success) {
    return res.status(400).json(result);
  }
  return res.json(result);
});

// 16.11 Admin: Fraud & Security Monitoring
app.get('/api/admin/referral-campaign/fraud', requireAdminAuth, (req, res) => {
  const { status = 'ALL', page = '1', limit = '25' } = req.query;
  return res.json(getAdminFraudReviews({
    status: String(status),
    page: parseInt(String(page), 10) || 1,
    limit: Math.min(100, parseInt(String(limit), 10) || 25),
  }));
});

app.post('/api/admin/referral-campaign/fraud/resolve', requireAdminAuth, (req, res) => {
  const { reviewId, status } = req.body;
  const result = resolveAdminFraudReview({ reviewId, status, adminUser: 'Master Admin' });
  if (!result.success) {
    return res.status(404).json(result);
  }
  return res.json(result);
});

// 16.12 Admin: Export Campaign Data as CSV
app.get('/api/admin/referral-campaign/export', requireAdminAuth, (req, res) => {
  const csv = exportAdminCampaignCsv();
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="referral_rush_export.csv"');
  return res.send(csv);
});

// 16.13 Admin: 1-Click Referral Rush Farm Audit for any Referrer
app.get('/api/admin/referral-campaign/audit/:referrerId', requireAdminAuth, async (req, res) => {
  const uid = String(req.params.referrerId || '').trim();
  const camp = ensureCampaignInitialized();
  const refs = (camp.referrals || []).filter(r => String(r.referrerId) === uid);
  const ips = new Set();
  const uas = new Set();
  let minJoin = Infinity;
  let maxJoin = 0;

  for (const r of refs) {
    if (r.ip && r.ip !== 'unknown') ips.add(r.ip);
    if (r.userAgent && r.userAgent !== 'unknown') uas.add(r.userAgent);
    if (r.joinedAt) {
      minJoin = Math.min(minJoin, r.joinedAt);
      maxJoin = Math.max(maxJoin, r.joinedAt);
    }
  }

  let refUsers = refs.map(r => db.users[String(r.referredId)]).filter(Boolean);
  if (isSupabaseConfigured() && refs.length > 0) {
    try {
      const refIds = refs.map(r => String(r.referredId)).slice(0, 200);
      const { data } = await supabase
        .from('users')
        .select('telegram_id, username, full_name, power, total_deposited_usd, is_agent_active')
        .in('telegram_id', refIds);
      if (Array.isArray(data) && data.length > 0) refUsers = data;
    } catch (_) {}
  }

  let activeMiners = 0;
  let depositors = 0;
  const sampleNames = [];
  for (const ru of refUsers) {
    if (ru.is_agent_active || ru.isAgentActive) activeMiners++;
    if ((ru.total_deposited_usd ?? ru.totalDepositedUsd ?? 0) > 0) depositors++;
    if (sampleNames.length < 8) {
      sampleNames.push({
        id: String(ru.telegram_id || ru.telegramId),
        name: ru.full_name || ru.fullName || ru.username || 'Miner',
        power: Number(ru.power) || 100,
        dep: Number(ru.total_deposited_usd ?? ru.totalDepositedUsd) || 0,
      });
    }
  }

  const timeSpanMinutes = maxJoin > minJoin ? Math.round((maxJoin - minJoin) / 60000) : 0;
  const referrerUser = await ensureUser(uid);
  const isHighRisk = refs.length >= 10 && depositors === 0 && (timeSpanMinutes <= 90 || activeMiners < Math.ceil(refs.length * 0.35));

  return res.json({
    success: true,
    referrer: {
      telegramId: uid,
      username: referrerUser?.username,
      fullName: referrerUser?.fullName,
      power: referrerUser?.power || 100,
      depositedUsd: referrerUser?.totalDepositedUsd || 0,
      isBanned: isUserBanned(uid),
    },
    totalRefs: refs.length,
    timeSpanMinutes,
    uniqueIps: ips.size,
    uniqueUserAgents: uas.size,
    activeMiners,
    depositors,
    verdict: isHighRisk ? 'HIGH_RISK_FARM' : depositors > 0 ? 'VERIFIED_LEGIT' : 'REVIEW_CAREFULLY',
    sampleNames,
  });
});

if (!IS_SERVERLESS) {
app.listen(PORT, () => {
  console.log(`Tesla Mining Farm Backend running on http://localhost:${PORT}`);
  // Automated rolling database backups (30s after boot + every 6 hours)
  setTimeout(() => { createAutomatedBackup('auto').catch(() => {}); }, 30000);
  setInterval(async () => {
    try {
      await initSupabaseSync();
      await createAutomatedBackup('auto');
    } catch (_) {}
  }, 6 * 60 * 60 * 1000);

  // Start Telegram bot long-polling
  startBot();

  // Start Multi-Chain Blockchain Deposit Watcher daemon (TON, BSC, TRON)
  startDepositWatcher();

  // Auto-Mirror Rapid Background Watcher daemon (polls every 15s with cache-busting)
  // Immediate trigger on boot
  // Boot-time mirror trigger REMOVED — prevents duplicate posts on Render zero-downtime deploys

  setInterval(async () => {
    try {
      if (db.settings?.autoMirror?.enabled && db.settings?.autoMirror?.autoCheck !== false) {
        await mirrorLatestPayoutProof(false);
      }
    } catch (e) {
      // background watcher non-blocking
    }
  }, 180000);

  // Background Worker: Check and trigger scheduled Telegram broadcasts
  setInterval(async () => {
    if (!db.scheduledBroadcasts || db.scheduledBroadcasts.length === 0) return;
    const now = Date.now();
    for (const job of db.scheduledBroadcasts) {
      if (job.status === 'PENDING' && Number(job.scheduledFor) <= now) {
        // Cross-instance dedup: Check if another container already started this job
        if (isSupabaseConfigured()) {
          try {
            const lockKey = `scheduled_broadcast_${job.id}_${job.scheduledFor}`;
            const { data: existing } = await supabase
              .from('tasks').select('type').eq('id', lockKey)
              .maybeSingle();
            if (existing && existing.type) {
              console.log(`[Scheduler] Skipped job ${job.id} — already claimed by another instance`);
              job.status = 'SENT';
              saveDb();
              continue;
            }
            // Claim the lock
            await supabase
              .from('tasks')
              .upsert({
                id: lockKey,
                title: 'SCHEDULED_BROADCAST_LOCK',
                reward: '0',
                type: JSON.stringify({ claimedAt: Date.now() }),
                target: 0
              }, { onConflict: 'id' });
          } catch (_) {}
        }
        console.log(`[Scheduler] Firing scheduled broadcast job "${job.title}" (${job.id})...`);
        job.status = 'SENDING';
        try {
          const tgRes = await broadcastTelegramMessage({
            messageText: job.message,
            photoUrl: job.photoUrl,
            buttons: job.buttons,
            targetAudience: job.targetAudience,
          });
          job.totalSent = tgRes.sent || 0;
          job.totalTargeted = tgRes.total || 0;
          job.lastExecutedAt = Date.now();

          recordBroadcastHistory({
            title: `[Auto-Timer] ${job.title}`,
            message: job.message,
            photoUrl: job.photoUrl,
            buttons: job.buttons,
            targetAudience: job.targetAudience,
            sentCount: tgRes.sent || 0,
            totalCount: tgRes.total || 0,
            failedCount: tgRes.failed || 0,
            adminUser: job.createdByUser || 'Automated Scheduler',
          });

          addAuditLog(
            'SCHEDULED_BROADCAST_EXECUTED',
            `Automated job "${job.title}" dispatched (${job.totalSent}/${job.totalTargeted} delivered)`,
            job.createdByUser || 'Scheduler'
          );

          if (job.recurrence === 'DAILY') {
            job.scheduledFor = now + 24 * 3600 * 1000;
            job.status = 'PENDING';
          } else if (job.recurrence === 'EVERY_3_DAYS') {
            job.scheduledFor = now + 3 * 24 * 3600 * 1000;
            job.status = 'PENDING';
          } else if (job.recurrence === 'WEEKLY') {
            job.scheduledFor = now + 7 * 24 * 3600 * 1000;
            job.status = 'PENDING';
          } else {
            job.status = 'SENT';
          }
        } catch (err) {
          console.error(`[Scheduler] Failed job ${job.id}:`, err);
          job.status = 'FAILED';
        }
        saveDb();
      }
    }
  }, 20000);

  // 6-Hour Session Expiry Alert Daemon (Checks every 60 seconds)
  // Sends individual alert when a user's 6h session ends (strictly once per session, rate-safe)
  setInterval(async () => {
    try {
      await checkAndNotifyExpiredSessions();
    } catch (e) {}
  }, 60000);

  // Keep-Alive Self-Ping: Prevents Render free tier from spinning down (uses tiny /api/ping to save bandwidth)
  setInterval(async () => {
    try {
      const pingUrl = process.env.RENDER_EXTERNAL_URL 
        ? `${process.env.RENDER_EXTERNAL_URL}/api/ping`
        : 'https://tesla-mining-ifub.onrender.com/api/ping';
      await fetch(pingUrl).catch(() => {});
    } catch (e) {
      // background pinger non-blocking
    }
  }, 5 * 60 * 1000); // Ping every 5 minutes
});
}

export default app;

