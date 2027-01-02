import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { AILAB_MATH } from './constants.js';
import { supabase, isSupabaseConfigured } from './supabase.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_SERVERLESS ? '/tmp/tesla-mining-data' : path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'database.json');

// Ensure data folder exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initial DB template - Clean production state (no dummy records)
const defaultDb = {
  users: {},
  deposits: [],
  payouts: [],
  transactions: [],
  referrals: [],
  tasks: [
    {
      id: 'task_topup_5',
      category: 'other',
      title: 'Top Up Balance: $5',
      rewardPower: 10000,
      icon: 'chip',
      target: 5.0,
      current: 0.0,
      completed: false,
      active: true,
      clicks: 0,
      maxClicks: 0,
    },
    {
      id: 'task_reinvest_5',
      category: 'other',
      title: 'Reinvest: $5',
      rewardPower: 10000,
      icon: 'chip',
      target: 5.0,
      current: 0.0,
      completed: false,
      active: true,
      clicks: 0,
      maxClicks: 0,
    },
    {
      id: 'task_join_tg',
      category: 'follow',
      title: 'Join Tesla Mining Payouts Channel',
      rewardPower: 2000,
      icon: 'telegram',
      link: 'https://t.me/TeslaMiningPayouts',
      completed: false,
      active: true,
      clicks: 0,
      maxClicks: 0,
    },
    {
      id: 'task_join_chat',
      category: 'social',
      title: 'Join Tesla Mining Community Chat',
      rewardPower: 1500,
      icon: 'telegram',
      link: 'https://t.me/TeslaMiningChat',
      completed: false,
      active: true,
      clicks: 0,
      maxClicks: 0,
    },
    {
      id: 'task_invite_3',
      category: 'referral',
      title: 'Invite 3 Friends',
      rewardPower: 15000,
      icon: 'friends',
      target: 3,
      current: 0,
      completed: false,
      active: true,
      clicks: 0,
      maxClicks: 0,
    },
    {
      id: 'task_invite_10',
      category: 'referral',
      title: 'Invite 10 Friends',
      rewardPower: 50000,
      icon: 'friends',
      target: 10,
      current: 0,
      completed: false,
      active: true,
      clicks: 0,
      maxClicks: 0,
    },
    {
      id: 'task_invite_25',
      category: 'referral',
      title: 'Invite 25 Friends',
      rewardPower: 150000,
      icon: 'friends',
      target: 25,
      current: 0,
      completed: false,
      active: true,
      clicks: 0,
      maxClicks: 0,
    },
  ],
  settings: {
    dailyProfitPercent: AILAB_MATH.DAILY_PROFIT_PERCENT,
    powerPerUsd: AILAB_MATH.POWER_PER_USD,
    tokensPerUsd: AILAB_MATH.TOKENS_PER_USD,
    usdPerToken: AILAB_MATH.USD_PER_TOKEN,
    sessionHours: AILAB_MATH.SESSION_HOURS,
    reinvestBonusPercent: AILAB_MATH.REINVEST_BONUS_PERCENT,
    minDepositUsd: AILAB_MATH.MIN_DEPOSIT_USD,
    minPayoutUsd: AILAB_MATH.MIN_PAYOUT_USD,
    minReinvestUsd: AILAB_MATH.MIN_REINVEST_USD,
    starterPower: 100,
    referralTiers: AILAB_MATH.REFERRAL_TIERS,
    referralJoinPower: AILAB_MATH.REFERRAL_JOIN_POWER,
    referralFirstDepositPower: AILAB_MATH.REFERRAL_FIRST_DEPOSIT_POWER,
    masterWallets: { ...AILAB_MATH.MASTER_WALLETS },
    depositNetworks: [...AILAB_MATH.DEPOSIT_NETWORKS],
    autoMirror: {
      enabled: true,
      sourceChannel: 'On-Chain RPC (BSC · TON · TRON)',
      targetChannel: '@TeslaMiningPayouts',
      autoCheck: true,
      lastPostId: '',
      mirroredPostIds: [],
      status: 'Running (Multi-Chain On-Chain Broadcaster)',
      totalMirrored: 0,
      lastSyncAt: null,
      recentSettlements: [],
    },
    payout_mirror_enabled: 'true',
    payout_mirror_target_channel: '@TeslaMiningPayouts',
    payout_mirror_chain_idx: 0,
    'payout_mirror_last_tx_bep-20': '',
    'payout_mirror_last_tx_ton': '',
    'payout_mirror_last_tx_trc-20': '',
  },
  announcement: {
    active: false,
    message: '⚡ Welcome to Tesla Mining Farm! Tap into high-frequency decentralized AI hashrate.',
    type: 'info',
    link: '',
  },
  maintenance: {
    active: false,
    message: '⚡ System undergoing scheduled high-capacity GPU cluster upgrade. Background mining continues safely.',
  },
  auditLogs: [],
  bannedUsers: {},
  scheduledBroadcasts: [],
  broadcastHistory: [],
  promoCodes: [],
  campaigns: [],
};

let db = { ...defaultDb };

// Load if local JSON exists
if (fs.existsSync(DB_PATH)) {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const loaded = JSON.parse(raw);
    const cleanLoadedUsers = {};
    for (const [id, u] of Object.entries(loaded.users || {})) {
      if (/^\d{6,12}$/.test(String(id))) {
        cleanLoadedUsers[id] = isSupabaseConfigured()
          ? { ...u, _isHydrated: false }
          : u;
      }
    }

    db = {
      ...defaultDb,
      ...loaded,
      settings: { ...defaultDb.settings, ...(loaded.settings || {}) },
      announcement: { ...defaultDb.announcement, ...(loaded.announcement || {}) },
      maintenance: { ...defaultDb.maintenance, ...(loaded.maintenance || {}) },
      auditLogs: loaded.auditLogs || [],
      bannedUsers: loaded.bannedUsers || {},
      users: cleanLoadedUsers,
      deposits: loaded.deposits || [],
      payouts: loaded.payouts || [],
      transactions: loaded.transactions || [],
      referrals: loaded.referrals || [],
      tasks: (loaded.tasks && loaded.tasks.length > 0 ? loaded.tasks : defaultDb.tasks).filter(t => t.id !== 'task_follow_x'),
      scheduledBroadcasts: loaded.scheduledBroadcasts || [],
      broadcastHistory: loaded.broadcastHistory || [],
      promoCodes: loaded.promoCodes || [],
      campaigns: loaded.campaigns || [],
    };
    if (db.settings) {
      db.settings.masterWallets = { ...AILAB_MATH.MASTER_WALLETS };
      db.settings.depositNetworks = [...AILAB_MATH.DEPOSIT_NETWORKS];
    }
  } catch (e) {
    console.error('Error loading DB, initializing default:', e.message);
  }
} else {
  const diskDb = { ...db };
  fs.promises.writeFile(DB_PATH, JSON.stringify(diskDb)).catch(() => {});
}

// Hydrate from Supabase if configured
export async function initSupabaseSync() {
  if (!isSupabaseConfigured()) return;
  try {
    // Paginate all users from Supabase to load ALL miners into cache (bypass 1000 limit)
    // IMPORTANT: .order() is required for stable pagination — without it, PostgreSQL can
    // return rows in a different order per page, causing users to be silently skipped.
    // Fast-boot hydration: Load active miners (depositors, active mining agents, and recent miners)
    // All other miners are hydrated on-demand via ensureUser(telegramId) to prevent Render free-tier OOM
    const [depositorsRes, agentsRes, highPowerRes, recentRes] = await Promise.all([
      supabase.from('users').select('*').gt('total_deposited_usd', 0).limit(1000),
      supabase.from('users').select('*').eq('is_agent_active', true).limit(1000),
      supabase.from('users').select('*').gt('power', 100).order('power', { ascending: false }).limit(1000),
      supabase.from('users').select('*').order('created_at', { ascending: false }).limit(1000),
    ]);

    const activeUsersMap = new Map();
    for (const chunk of [depositorsRes.data, agentsRes.data, highPowerRes.data, recentRes.data]) {
      if (Array.isArray(chunk)) {
        for (const u of chunk) {
          if (u && u.telegram_id && /^\d{6,12}$/.test(String(u.telegram_id))) {
            activeUsersMap.set(String(u.telegram_id), u);
          }
        }
      }
    }
    const allUsers = Array.from(activeUsersMap.values());

    if (allUsers.length > 0) {
      const now = Date.now();
      for (const u of allUsers) {
        const tgIdStr = String(u.telegram_id || '');
        // Only load real Telegram IDs (numeric IDs 6-12 digits)
        if (!/^\d{6,12}$/.test(tgIdStr)) continue;

        const existing = db.users[tgIdStr] || {};
        // If user is already hydrated & active in memory within the last 5 minutes, do not overwrite live in-memory state with periodic snapshot
        if (existing._isHydrated && existing.lastSeenAt && (now - existing.lastSeenAt) < 5 * 60 * 1000) {
          continue;
        }
        const power = Math.max(Number(u.power) || 0, existing.power || 0) || 100;
        let tokens = Math.max(Number(u.tokens) || 0, existing.tokens || 0);
        const usdBalance = Math.max(Number(u.usd_balance) || 0, existing.usdBalance || 0);
        const totalDepositedUsd = Math.max(Number(u.total_deposited_usd) || 0, existing.totalDepositedUsd || 0);
        const totalWithdrawnUsd = Math.max(Number(u.total_withdrawn_usd) || 0, existing.totalWithdrawnUsd || 0);
        const totalReinvestedUsd = Math.max(Number(u.total_reinvested_usd) || 0, existing.totalReinvestedUsd || 0);

        let agentStartedAt = Math.max(Number(u.agent_started_at) || 0, existing.agentStartedAt || 0) || now;
        let agentExpiresAt = Math.max(Number(u.agent_expires_at) || 0, existing.agentExpiresAt || 0);
        let lastHarvestAt = Math.max(Number(u.last_harvest_at) || 0, existing.lastHarvestAt || 0) || now;

        // Manual 6h mining session: if expired, harvest and stop
        // Preserves active session if EITHER Supabase OR in-memory was active
        let isAgentActive = Boolean((u.is_agent_active || existing.isAgentActive) && agentExpiresAt && agentExpiresAt > now);
        if (agentExpiresAt && agentExpiresAt <= now) {
          const effectiveEnd = Math.min(now, agentExpiresAt);
          if (effectiveEnd > lastHarvestAt) {
            const elapsedSeconds = Math.max(0, (effectiveEnd - lastHarvestAt) / 1000);
            const math = getEffectiveMath();
            const dailyTokensPerPower = math.DAILY_TOKENS_PER_POWER || (3000 / 30000);
            const tokensPerSecPerPower = dailyTokensPerPower / 86400;
            const mined = elapsedSeconds * power * tokensPerSecPerPower;
            tokens += mined;
          }
          isAgentActive = false;
          agentExpiresAt = 0;
          agentStartedAt = 0;
          lastHarvestAt = now;
        } else if (!agentExpiresAt) {
          isAgentActive = false;
          agentExpiresAt = 0;
        }

        const verifiedDepositNow = Math.max(Number(existing.verifiedDepositNow) || 0, totalDepositedUsd);
        const withdrawalUnlocked = existing.withdrawalUnlocked || verifiedDepositNow >= 3.0;

        db.users[tgIdStr] = {
          ...existing,
          telegramId: tgIdStr,
          username: u.username || existing.username,
          fullName: u.full_name || existing.fullName,
          usdBalance,
          tokens,
          power,
          isAgentActive,
          agentStartedAt,
          agentExpiresAt,
          lastHarvestAt,
          totalDepositedUsd,
          totalWithdrawnUsd,
          totalReinvestedUsd,
          referralCode: u.referral_code || tgIdStr,
          referredBy: u.referred_by || null,
          claimedTasks: existing.claimedTasks || [],
          claimedChannelBonus: existing.claimedChannelBonus || power > 100 || totalDepositedUsd > 0,
          hasStartedBot: existing.hasStartedBot !== undefined ? Boolean(existing.hasStartedBot) : true,
          createdAt: Number(u.created_at) || now,
          verifiedDepositNow,
          withdrawalUnlocked,
          _isHydrated: true,
          _isPlaceholder: false,
        };

        // Self-Healing writeback: if local/merged values are higher than Supabase, queue for Supabase update
        if (
          power > (Number(u.power) || 0) ||
          tokens > (Number(u.tokens) || 0) ||
          usdBalance > (Number(u.usd_balance) || 0) ||
          totalReinvestedUsd > (Number(u.total_reinvested_usd) || 0) ||
          totalDepositedUsd > (Number(u.total_deposited_usd) || 0) ||
          isAgentActive !== Boolean(u.is_agent_active)
        ) {
          pendingUsersToSync.add(db.users[tgIdStr]);
        }
      }
      console.log(`[Supabase] Loaded ${Object.keys(db.users).length} real miners into cache.`);
      if (pendingUsersToSync.size > 0) {
        saveDb();
      }

      // Populate db.referrals for any user that was referred
      if (!db.referrals) db.referrals = [];
      for (const [id, u] of Object.entries(db.users)) {
        if (u.referredBy && String(u.referredBy) !== String(id)) {
          const isVerified = Boolean(u.claimedChannelBonus || (u.power && u.power > 100) || (u.totalDepositedUsd && u.totalDepositedUsd > 0) || u.hasStartedBot);
          const existing = db.referrals.find(r => String(r.referredId) === String(id));
          if (!existing) {
            db.referrals.push({
              id: `ref_${id}`,
              referrerId: String(u.referredBy),
              referredId: String(id),
              name: u.fullName || u.username || `Miner #${String(id).slice(-4)}`,
              level: 1,
              commissionEarnedTokens: 0,
              commissionEarnedUsd: 0.0,
              verified: isVerified,
              joinedAt: u.createdAt || Date.now(),
            });
          } else if (isVerified && !existing.verified) {
            existing.verified = true;
          }
        }
      }
    }

    // Automatically reconcile blockchain deposits & payouts from Supabase and user totals
    await reconcileDepositsAndPayouts();

    // Hydrate & persist tasks from Supabase so admin tasks never reset on redeploy
    try {
      // Strictly query actual tasks (like 'task_%') to bypass thousands of lock rows and avoid 1000 limit
      const { data: remoteTasks, error: taskErr } = await supabase
        .from('tasks')
        .select('*')
        .like('id', 'task_%');
      if (!taskErr && remoteTasks && remoteTasks.length > 0) {
        const loadedTasks = remoteTasks.map(rt => {
          let extra = {};
          try {
            extra = typeof rt.type === 'string' ? JSON.parse(rt.type) : (rt.type || {});
          } catch (_) {
            extra = { category: rt.type };
          }
          return {
            id: rt.id,
            title: rt.title,
            rewardPower: Number(rt.reward) || 0,
            target: Number(rt.target) || 0,
            current: 0,
            category: extra.category || 'promoter',
            icon: extra.icon || 'megaphone',
            link: extra.link || null,
            active: extra.active !== false,
            clicks: Number(extra.clicks || 0),
            maxClicks: Number(extra.maxClicks || rt.target || 0),
            completed: false,
          };
        });

        // Merge: Keep all loaded tasks from Supabase and preserve existing memory tasks
        const taskMap = new Map();
        for (const t of (db.tasks || [])) {
          if (t && t.id && t.id.startsWith('task_') && !isBannedTask(t)) taskMap.set(t.id, t);
        }
        for (const t of loadedTasks) {
          if (!isBannedTask(t)) taskMap.set(t.id, t);
        }
        db.tasks = Array.from(taskMap.values()).filter(t => !isBannedTask(t));
        console.log(`[Supabase Sync] Successfully loaded ${db.tasks.length} tasks from Supabase.`);
      }
    } catch (tErr) {
      console.warn('[Supabase] Tasks hydration notice:', tErr.message);
    }

    // Hydrate campaigns (tracking links) from Supabase (both campaigns table and tasks fallback)
    try {
      let loadedCampaigns = [];
      try {
        const { data: remoteCampaigns, error: campErr } = await supabase.from('campaigns').select('*');
        if (!campErr && remoteCampaigns && remoteCampaigns.length > 0) {
          for (const rc of remoteCampaigns) {
            if (rc.id === '__referral_rush_snapshot__' && rc.note) {
              try {
                const parsed = JSON.parse(rc.note);
                if (parsed && typeof parsed === 'object' && parsed.campaign) {
                  db.referralCampaign = parsed;
                  console.log(`[Supabase Sync] Restored Referral Rush campaign (${(parsed.referrals || []).length} referrals, ${(parsed.payouts || []).length} payouts).`);
                }
              } catch (_) {}
              continue;
            }
            loadedCampaigns.push({
              id: rc.id,
              name: rc.name,
              slug: rc.slug,
              note: rc.note || '',
              clicks: Number(rc.clicks || 0),
              createdAt: Number(rc.created_at || Date.now()),
            });
          }
        }
      } catch (_) {}

      // Fallback: check tasks table for resilient camp_ records (and Referral Rush snapshot)
      try {
        const { data: campTasks } = await supabase.from('tasks').select('*').like('id', 'camp_%');
        if (campTasks && campTasks.length > 0) {
          for (const ct of campTasks) {
            if (ct.id === 'camp_referral_rush_snapshot' && ct.type) {
              try {
                const parsed = JSON.parse(ct.type);
                if (parsed && typeof parsed === 'object' && parsed.campaign) {
                  db.referralCampaign = parsed;
                  console.log(`[Supabase Sync] Restored Referral Rush campaign from tasks snapshot (${(parsed.referrals || []).length} referrals, ${(parsed.payouts || []).length} payouts).`);
                }
              } catch (_) {}
              continue;
            }
            let extra = {};
            try { extra = JSON.parse(ct.type); } catch (_) {}
            const campId = String(ct.id).replace(/^camp_/, '');
            if (!loadedCampaigns.some(c => c.id === campId || c.slug === (extra.slug || ct.title))) {
              loadedCampaigns.push({
                id: campId,
                name: ct.title,
                slug: extra.slug || ct.title,
                note: extra.note || '',
                clicks: Number(extra.clicks || 0),
                createdAt: Number(extra.createdAt || Date.now()),
              });
            }
          }
        }
      } catch (_) {}

      if (loadedCampaigns.length > 0) {
        const campMap = new Map((db.campaigns || []).map(c => [c.id || c.slug, c]));
        for (const c of loadedCampaigns) {
          campMap.set(c.id || c.slug, c);
        }
        db.campaigns = Array.from(campMap.values());
        console.log(`[Supabase Sync] Successfully loaded ${db.campaigns.length} campaigns from Supabase.`);
      }
    } catch (cErr) {
      console.warn('[Supabase] Campaigns hydration notice:', cErr.message);
    }
  } catch (err) {
    console.warn('[Supabase] Initial sync notice:', err.message);
  }
}

// Permanently banned tasks (never loaded, never synced, never claimable)
export function isBannedTask(t) {
  if (!t) return true;
  const str = `${t.id || ''} ${t.title || ''} ${t.link || ''}`.toLowerCase();
  return (
    str.includes('smartearner') ||
    str.includes('trxminingprobot') ||
    str.includes('javashinfo207') ||
    str.includes('zyntraog') ||
    str.includes('task_follow_twitter') ||
    str.includes('teslaminingfarm') ||
    str.includes('follow tesla mining')
  );
}

// Write-through helper for tasks to Supabase
export async function syncTaskToSupabase(task) {
  if (!isSupabaseConfigured() || !task || isBannedTask(task)) return;
  try {
    const extra = {
      category: task.category || 'other',
      icon: task.icon || 'chip',
      link: task.link || null,
      active: task.active !== false,
      clicks: task.clicks || 0,
      maxClicks: task.maxClicks || 0,
    };
    const row = {
      id: String(task.id),
      title: task.title,
      reward: String(task.rewardPower || task.reward || 0),
      type: JSON.stringify(extra),
      target: Number(task.target || task.maxClicks || 0),
    };
    await supabase.from('tasks').upsert(row, { onConflict: 'id' });
    console.log(`[Supabase] Saved task ${task.id} (${task.title}) to Supabase.`);
  } catch (err) {
    console.warn('[Supabase] syncTask error:', err.message);
  }
}

// Helper to remove task from Supabase
export async function deleteTaskFromSupabase(taskId) {
  if (!isSupabaseConfigured() || !taskId) return;
  try {
    await supabase.from('tasks').delete().eq('id', String(taskId));
    console.log(`[Supabase] Deleted task ${taskId} from Supabase.`);
  } catch (err) {
    console.warn('[Supabase] deleteTask error:', err.message);
  }
}

// Write-through helper for campaigns to Supabase (dual-write to campaigns & tasks backup)
export async function syncCampaignToSupabase(campaign) {
  if (!isSupabaseConfigured() || !campaign) return;
  try {
    // 1. Write to campaigns table if exists
    try {
      const row = {
        id: String(campaign.id),
        name: campaign.name,
        slug: campaign.slug,
        note: campaign.note || '',
        clicks: Number(campaign.clicks || 0),
        created_at: Number(campaign.createdAt || Date.now()),
      };
      await supabase.from('campaigns').upsert(row, { onConflict: 'id' });
    } catch (_) {}

    // 2. Resilient backup to tasks table
    try {
      const backupRow = {
        id: `camp_${campaign.id}`,
        title: campaign.name,
        reward: '0',
        type: JSON.stringify({
          isCampaign: true,
          slug: campaign.slug,
          note: campaign.note || '',
          clicks: Number(campaign.clicks || 0),
          createdAt: Number(campaign.createdAt || Date.now()),
        }),
        target: 0,
      };
      await supabase.from('tasks').upsert(backupRow, { onConflict: 'id' });
    } catch (_) {}

    console.log(`[Supabase] Saved campaign ${campaign.id} (${campaign.name}) to Supabase.`);
  } catch (err) {
    console.warn('[Supabase] syncCampaign error:', err.message);
  }
}

// Helper to remove campaign from Supabase
export async function deleteCampaignFromSupabase(campaignId) {
  if (!isSupabaseConfigured() || !campaignId) return;
  try {
    try { await supabase.from('campaigns').delete().eq('id', String(campaignId)); } catch (_) {}
    try { await supabase.from('tasks').delete().eq('id', `camp_${campaignId}`); } catch (_) {}
    console.log(`[Supabase] Deleted campaign ${campaignId} from Supabase.`);
  } catch (err) {
    console.warn('[Supabase] deleteCampaign error:', err.message);
  }
}

// Write-through helper for deposits to Supabase
export async function syncDepositToSupabase(deposit) {
  if (!isSupabaseConfigured() || !deposit) return;
  try {
    const row = {
      id: String(deposit.id),
      telegram_id: String(deposit.telegramId),
      network: deposit.network || 'USDT',
      amount_usd: Number(deposit.amountUsd) || 0,
      tx_hash: deposit.txHash || null,
      status: deposit.status || 'CONFIRMED',
      created_at: Number(deposit.timestamp || deposit.createdAt) || Date.now(),
    };
    await supabase.from('deposits').upsert(row, { onConflict: 'id' });
  } catch (err) {
    console.warn('[Supabase] syncDeposit error:', err.message);
  }
}

// Write-through helper for payouts to Supabase
export async function syncPayoutToSupabase(payout) {
  if (!isSupabaseConfigured() || !payout) return;
  try {
    const row = {
      id: String(payout.id),
      telegram_id: String(payout.telegramId),
      network: payout.network || 'USDT (TON)',
      address: payout.address || '',
      amount_usd: Number(payout.amountUsd) || 0,
      status: payout.status || 'PROCESSING',
      created_at: Number(payout.timestamp || payout.createdAt) || Date.now(),
    };
    await supabase.from('payouts').upsert(row, { onConflict: 'id' });
  } catch (err) {
    console.warn('[Supabase] syncPayout error:', err.message);
  }
}

// Reconcile deposits and payouts from both Supabase cloud and user balance ledgers
export async function reconcileDepositsAndPayouts() {
  if (!db.deposits) db.deposits = [];
  if (!db.payouts) db.payouts = [];

  // 1. Fetch remote deposits & payouts from Supabase if configured (paginated)
  if (isSupabaseConfigured()) {
    try {
      let remoteDeposits = [];
      let depFrom = 0;
      while (true) {
        const { data: depChunk, error: depErr } = await supabase.from('deposits').select('*').order('created_at', { ascending: true }).range(depFrom, depFrom + 999);
        if (depErr || !depChunk || depChunk.length === 0) break;
        remoteDeposits.push(...depChunk);
        if (depChunk.length < 1000) break;
        depFrom += 1000;
      }

      if (remoteDeposits.length > 0) {
        for (const rd of remoteDeposits) {
          if (String(rd.id || '').startsWith('dep_rec_') || String(rd.tx_hash || '').startsWith('0x_bsc_verified_')) continue;
          const exists = db.deposits.some(d => d.id === rd.id || (d.txHash && rd.tx_hash && d.txHash.toLowerCase() === rd.tx_hash.toLowerCase()));
          if (!exists) {
            db.deposits.push({
              id: rd.id,
              telegramId: String(rd.telegram_id),
              network: rd.network || 'USDT',
              amountUsd: Number(rd.amount_usd) || 0,
              powerGained: Math.floor((Number(rd.amount_usd) || 0) * 10000),
              txHash: rd.tx_hash || 'Verified Blockchain Deposit',
              status: rd.status || 'CONFIRMED',
              isAuto: true,
              timestamp: Number(rd.created_at) || Date.now(),
            });
          }
        }
      }

      let remotePayouts = [];
      let payFrom = 0;
      while (true) {
        const { data: payChunk, error: payErr } = await supabase.from('payouts').select('*').order('created_at', { ascending: true }).range(payFrom, payFrom + 999);
        if (payErr || !payChunk || payChunk.length === 0) break;
        remotePayouts.push(...payChunk);
        if (payChunk.length < 1000) break;
        payFrom += 1000;
      }

      if (remotePayouts.length > 0) {
        for (const rp of remotePayouts) {
          const exists = db.payouts.some(p => p.id === rp.id);
          if (!exists) {
            db.payouts.push({
              id: rp.id,
              telegramId: String(rp.telegram_id),
              network: rp.network || 'USDT (TON)',
              address: rp.address || '',
              amountUsd: Number(rp.amount_usd) || 0,
              status: rp.status || 'COMPLETED',
              timestamp: Number(rp.created_at) || Date.now(),
            });
          }
        }
      }
    } catch (e) {
      console.warn('[Supabase] Reconcile pull error:', e.message);
    }
  }

  // Filter out any stale synthetic deposits (show only real blockchain deposits)
  if (db.deposits) {
    db.deposits = db.deposits.filter(
      (d) =>
        !String(d.id || '').startsWith('dep_rec_') &&
        !String(d.txHash || '').startsWith('0x_bsc_verified_')
    );
  }

  // 2. SELF-HEALING: Auto-reconcile user balances & mining power against all confirmed deposits!
  // Ensures NO confirmed deposit is ever left uncredited in a user's account.
  const depositsByUser = {};
  for (const dep of (db.deposits || [])) {
    if (dep.status === 'REJECTED' || !dep.amountUsd) continue;
    const tid = String(dep.telegramId || dep.telegram_id || '');
    if (!/^\d{6,12}$/.test(tid)) continue;
    if (!depositsByUser[tid]) depositsByUser[tid] = [];
    depositsByUser[tid].push(dep);
  }

  for (const [tid, userDeps] of Object.entries(depositsByUser)) {
    const totalDepositAmount = Number(userDeps.reduce((sum, d) => sum + (Number(d.amountUsd) || 0), 0).toFixed(4));
    const user = await ensureUser(tid);
    if (isSupabaseConfigured() && user._isPlaceholder && !user._isHydrated) continue;
    const currentDeposited = Number(user.totalDepositedUsd) || 0;

    if (currentDeposited < totalDepositAmount) {
      const missingUsd = Number((totalDepositAmount - currentDeposited).toFixed(4));
      const missingPower = Math.floor(missingUsd * 10000);

      user.usdBalance = Number(((user.usdBalance || 0) + missingUsd).toFixed(4));
      user.totalDepositedUsd = totalDepositAmount;
      user.power = (user.power || 100) + missingPower;
      user.verifiedDepositNow = totalDepositAmount;
      if (totalDepositAmount >= 3.00) {
        user.withdrawalUnlocked = true;
        user.withdrawalUnlockedAt = Date.now();
      }

      console.log(`[Deposit Reconciled] Credited missing deposit $${missingUsd} USD (+${missingPower.toLocaleString()} GH/s) to User ${tid}. New power: ${user.power.toLocaleString()} GH/s, balance: $${user.usdBalance}`);
      saveDb(user);
      if (isSupabaseConfigured()) {
        await syncUserImmediatelyToSupabase(user);
      }
    } else {
      if (!user.verifiedDepositNow || user.verifiedDepositNow < totalDepositAmount) {
        user.verifiedDepositNow = totalDepositAmount;
        if (totalDepositAmount >= 3.00) {
          user.withdrawalUnlocked = true;
        }
      }
    }
  }

  for (const [id, user] of Object.entries(db.users || {})) {
    const totalWithdrawn = Number(user.totalWithdrawnUsd) || 0;
    if (totalWithdrawn > 0) {
      const existingWithdrawnSum = db.payouts
        .filter(p => String(p.telegramId) === String(id) && p.status !== 'REJECTED')
        .reduce((sum, p) => sum + (Number(p.amountUsd) || 0), 0);

      const missingPayout = Number((totalWithdrawn - existingWithdrawnSum).toFixed(4));
      if (missingPayout >= 0.01) {
        const rec = {
          id: `payout_rec_${id}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          telegramId: String(id),
          network: 'USDT (TON)',
          address: 'Verified Miner Destination',
          amountUsd: missingPayout,
          status: 'COMPLETED',
          timestamp: user.createdAt || Date.now(),
          processedAt: Date.now(),
        };
        db.payouts.unshift(rec);
        await syncPayoutToSupabase(rec);
      }
    }
  }

  try {
    const diskDb = { ...db };
    fs.promises.writeFile(DB_PATH, JSON.stringify(diskDb)).catch(() => {});
  } catch (e) {}
  console.log(`[Supabase Sync] Reconciled. Live deposits ledger: ${db.deposits.length}, Payouts: ${db.payouts.length}`);
}

let saveTimeout = null;
const pendingUsersToSync = new Set();

export async function flushSaveDb() {
  if (saveTimeout) {
    clearTimeout(saveTimeout);
    saveTimeout = null;
  }
  try {
    if (!IS_SERVERLESS || pendingUsersToSync.size > 0) {
      const diskDb = { ...db };
      await fs.promises.writeFile(DB_PATH, JSON.stringify(diskDb));
    }

    // Async write-through to Supabase if configured
    if (isSupabaseConfigured()) {
      if (pendingUsersToSync.size === 0) return;
      const usersToSync = Array.from(pendingUsersToSync);
      pendingUsersToSync.clear();

      const validUsers = usersToSync.filter(u => u && u.telegramId && !u._isPlaceholder && u._isHydrated && /^\d{6,12}$/.test(String(u.telegramId)));
      if (validUsers.length === 0) return;

      // Upsert in batches of 50 to avoid payload limits / timeouts
      for (let i = 0; i < validUsers.length; i += 50) {
        const chunk = validUsers.slice(i, i + 50);
        const chunkIds = chunk.map(u => String(u.telegramId));

        // ANTI-WIPE SHIELD: Fetch current Supabase values to ensure balances, power, deposits, referrals & join date NEVER regress!
        // If this pre-fetch fails, re-queue and abort batch rather than risking overwriting Supabase.
        let currentMap = new Map();
        let preFetchOk = false;
        try {
          const { data: existingRows, error: fetchError } = await supabase.from('users')
            .select('telegram_id, power, usd_balance, tokens, total_deposited_usd, total_withdrawn_usd, total_reinvested_usd, referred_by, created_at')
            .in('telegram_id', chunkIds);
          if (!fetchError && Array.isArray(existingRows)) {
            existingRows.forEach(r => currentMap.set(String(r.telegram_id), r));
            preFetchOk = true;
          } else if (fetchError) {
            console.warn('[Supabase saveDb fetch error]:', fetchError.message);
          }
        } catch (fetchErr) {
          console.warn('[Supabase saveDb fetch error]:', fetchErr.message);
        }

        if (!preFetchOk) {
          chunk.forEach(u => pendingUsersToSync.add(u));
          continue;
        }

        const nowTs = Date.now();
        const rows = chunk.map(u => {
          const current = currentMap.get(String(u.telegramId));
          const allowBalanceDecrease = Boolean(u._allowBalanceDecreaseUntil && u._allowBalanceDecreaseUntil > nowTs);
          const allowPowerDecrease = Boolean(u._allowPowerDecreaseUntil && u._allowPowerDecreaseUntil > nowTs);

          let safePower = Number(u.power) || 100;
          let safeUsd = Math.max(0, Number(u.usdBalance) || 0);
          let safeTokens = Math.max(0, Number(u.tokens) || 0);
          let safeDep = Number(u.totalDepositedUsd) || 0;
          let safeWith = Math.max(0, Number(u.totalWithdrawnUsd) || 0);
          let safeReinv = Number(u.totalReinvestedUsd) || 0;
          let safeRefBy = u.referredBy || null;
          let safeCreatedAt = Number(u.createdAt) || nowTs;

          if (current) {
            if (!allowPowerDecrease) {
              safePower = Math.max(safePower, Number(current.power) || 0);
            }
            if (!allowBalanceDecrease) {
              safeUsd = Math.max(safeUsd, Number(current.usd_balance) || 0);
              safeTokens = Math.max(safeTokens, Number(current.tokens) || 0);
            }
            safeDep = Math.max(safeDep, Number(current.total_deposited_usd) || 0);
            safeWith = Math.max(safeWith, Number(current.total_withdrawn_usd) || 0);
            safeReinv = Math.max(safeReinv, Number(current.total_reinvested_usd) || 0);
            safeRefBy = safeRefBy || current.referred_by || null;
            const curCreated = Number(current.created_at) || 0;
            if (curCreated > 0 && safeCreatedAt > 0) {
              safeCreatedAt = Math.min(safeCreatedAt, curCreated);
            } else if (curCreated > 0) {
              safeCreatedAt = curCreated;
            }

            u.power = safePower;
            u.usdBalance = safeUsd;
            u.tokens = safeTokens;
            u.totalDepositedUsd = safeDep;
            u.totalWithdrawnUsd = safeWith;
            u.totalReinvestedUsd = safeReinv;
            u.referredBy = safeRefBy;
            u.createdAt = safeCreatedAt;
          }

          return {
            telegram_id: String(u.telegramId),
            username: u.username || null,
            full_name: u.fullName || null,
            usd_balance: safeUsd,
            tokens: safeTokens,
            power: safePower,
            is_agent_active: Boolean(u.isAgentActive && u.agentExpiresAt && u.agentExpiresAt > nowTs),
            agent_started_at: Number(u.agentStartedAt) || 0,
            agent_expires_at: Number(u.agentExpiresAt) || 0,
            last_harvest_at: Number(u.lastHarvestAt) || nowTs,
            total_deposited_usd: safeDep,
            total_withdrawn_usd: safeWith,
            total_reinvested_usd: safeReinv,
            referral_code: u.referralCode || String(u.telegramId),
            referred_by: safeRefBy,
            created_at: safeCreatedAt,
          };
        });

        const { error } = await supabase.from('users').upsert(rows, { onConflict: 'telegram_id' });
        if (error) {
          console.error('[Supabase saveDb batch error]:', error.message);
          chunk.forEach(u => pendingUsersToSync.add(u));
        }
      }
    }
  } catch (e) {
    console.error('Failed to save DB:', e.message);
  }
}

export function saveDb(targetUser = null) {
  // CRITICAL ANTI-WIPE SHIELD: Never sync an unhydrated or placeholder user to Supabase!
  if (targetUser && targetUser.telegramId) {
    if (!targetUser._isPlaceholder && (!isSupabaseConfigured() || targetUser._isHydrated)) {
      pendingUsersToSync.add(targetUser);
    }
  }
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    flushSaveDb().catch(() => {});
  }, IS_SERVERLESS ? 50 : 400);
}

export function getEffectiveMath() {
  const s = db.settings || {};
  return {
    ...AILAB_MATH,
    DAILY_PROFIT_PERCENT: s.dailyProfitPercent ?? AILAB_MATH.DAILY_PROFIT_PERCENT,
    POWER_PER_USD: s.powerPerUsd ?? AILAB_MATH.POWER_PER_USD,
    TOKENS_PER_USD: s.tokensPerUsd ?? AILAB_MATH.TOKENS_PER_USD,
    USD_PER_TOKEN: s.usdPerToken ?? (1 / (s.tokensPerUsd || 10000)),
    SESSION_HOURS: s.sessionHours ?? AILAB_MATH.SESSION_HOURS,
    SESSION_DURATION_MS: (s.sessionHours ?? AILAB_MATH.SESSION_HOURS) * 3600 * 1000,
    REINVEST_BONUS_PERCENT: s.reinvestBonusPercent ?? AILAB_MATH.REINVEST_BONUS_PERCENT,
    MIN_DEPOSIT_USD: s.minDepositUsd ?? AILAB_MATH.MIN_DEPOSIT_USD,
    MIN_PAYOUT_USD: s.minPayoutUsd ?? AILAB_MATH.MIN_PAYOUT_USD,
    MIN_REINVEST_USD: s.minReinvestUsd ?? AILAB_MATH.MIN_REINVEST_USD,
    REFERRAL_TIERS: s.referralTiers ?? AILAB_MATH.REFERRAL_TIERS,
    REFERRAL_JOIN_POWER: s.referralJoinPower ?? AILAB_MATH.REFERRAL_JOIN_POWER,
    REFERRAL_FIRST_DEPOSIT_POWER: s.referralFirstDepositPower ?? AILAB_MATH.REFERRAL_FIRST_DEPOSIT_POWER,
    MASTER_WALLETS: AILAB_MATH.MASTER_WALLETS,
    DEPOSIT_NETWORKS: AILAB_MATH.DEPOSIT_NETWORKS,
    STARTER_POWER: s.starterPower ?? 100,
    DAILY_TOKENS_PER_POWER: ((s.dailyProfitPercent ?? AILAB_MATH.DAILY_PROFIT_PERCENT) / 100) * (s.tokensPerUsd ?? AILAB_MATH.TOKENS_PER_USD) / (s.powerPerUsd ?? AILAB_MATH.POWER_PER_USD),
    TOKENS_PER_SECOND_PER_POWER: (((s.dailyProfitPercent ?? AILAB_MATH.DAILY_PROFIT_PERCENT) / 100) * (s.tokensPerUsd ?? AILAB_MATH.TOKENS_PER_USD) / (s.powerPerUsd ?? AILAB_MATH.POWER_PER_USD)) / 86400,
  };
}

// Write a single user record directly to Supabase immediately (with full anti-wipe guard)
export async function syncUserImmediatelyToSupabase(user) {
  if (!isSupabaseConfigured() || !user || !user.telegramId || user._isPlaceholder || !user._isHydrated) return;
  try {
    const tgId = String(user.telegramId);
    const nowTs = Date.now();
    const allowBalanceDecrease = Boolean(user._allowBalanceDecreaseUntil && user._allowBalanceDecreaseUntil > nowTs);
    const allowPowerDecrease = Boolean(user._allowPowerDecreaseUntil && user._allowPowerDecreaseUntil > nowTs);

    let safePower = Number(user.power) || 100;
    let safeUsd = Math.max(0, Number(user.usdBalance) || 0);
    let safeTokens = Math.max(0, Number(user.tokens) || 0);
    let safeDep = Number(user.totalDepositedUsd) || 0;
    let safeWith = Math.max(0, Number(user.totalWithdrawnUsd) || 0);
    let safeReinv = Number(user.totalReinvestedUsd) || 0;
    let safeRefBy = user.referredBy || null;
    let safeCreatedAt = Number(user.createdAt) || nowTs;

    try {
      const { data: existing, error: fetchError } = await supabase.from('users')
        .select('power, usd_balance, tokens, total_deposited_usd, total_withdrawn_usd, total_reinvested_usd, referred_by, created_at')
        .eq('telegram_id', tgId)
        .maybeSingle();
      if (fetchError) {
        // Abort immediate upsert if pre-fetch fails so we never overwrite blindly; queue via saveDb instead
        pendingUsersToSync.add(user);
        saveDb(user);
        return;
      }
      if (existing) {
        if (!allowPowerDecrease) {
          safePower = Math.max(safePower, Number(existing.power) || 0);
        }
        if (!allowBalanceDecrease) {
          safeUsd = Math.max(safeUsd, Number(existing.usd_balance) || 0);
          safeTokens = Math.max(safeTokens, Number(existing.tokens) || 0);
        }
        safeDep = Math.max(safeDep, Number(existing.total_deposited_usd) || 0);
        safeWith = Math.max(safeWith, Number(existing.total_withdrawn_usd) || 0);
        safeReinv = Math.max(safeReinv, Number(existing.total_reinvested_usd) || 0);
        safeRefBy = safeRefBy || existing.referred_by || null;
        const curCreated = Number(existing.created_at) || 0;
        if (curCreated > 0 && safeCreatedAt > 0) {
          safeCreatedAt = Math.min(safeCreatedAt, curCreated);
        } else if (curCreated > 0) {
          safeCreatedAt = curCreated;
        }

        user.power = safePower;
        user.usdBalance = safeUsd;
        user.tokens = safeTokens;
        user.totalDepositedUsd = safeDep;
        user.totalWithdrawnUsd = safeWith;
        user.totalReinvestedUsd = safeReinv;
        user.referredBy = safeRefBy;
        user.createdAt = safeCreatedAt;
      }
    } catch (_) {
      pendingUsersToSync.add(user);
      saveDb(user);
      return;
    }

    const row = {
      telegram_id: tgId,
      username: user.username || null,
      full_name: user.fullName || null,
      usd_balance: safeUsd,
      tokens: safeTokens,
      power: safePower,
      is_agent_active: Boolean(user.isAgentActive && user.agentExpiresAt && user.agentExpiresAt > nowTs),
      agent_started_at: Number(user.agentStartedAt) || 0,
      agent_expires_at: Number(user.agentExpiresAt) || 0,
      last_harvest_at: Number(user.lastHarvestAt) || nowTs,
      total_deposited_usd: safeDep,
      total_withdrawn_usd: safeWith,
      total_reinvested_usd: safeReinv,
      referral_code: user.referralCode || tgId,
      referred_by: safeRefBy,
      created_at: safeCreatedAt,
    };
    await supabase.from('users').upsert([row], { onConflict: 'telegram_id' });
  } catch (err) {
    console.error('[Supabase syncUserImmediately error]:', err.message);
  }
}

// Fast incremental sync for Admin Panel (fetches latest registered/active users in <50ms)
export async function syncRecentUsersFromSupabase(limit = 200) {
  if (!isSupabaseConfigured()) return 0;
  try {
    const { data: recentRows, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error || !Array.isArray(recentRows)) return 0;
    const now = Date.now();
    let merged = 0;
    for (const u of recentRows) {
      const tgIdStr = String(u.telegram_id || '');
      if (!/^\d{6,12}$/.test(tgIdStr)) continue;
      const existing = db.users[tgIdStr];
      // Preserve live in-memory state if hydrated & recently active
      if (existing && existing._isHydrated && existing.lastSeenAt && (now - existing.lastSeenAt) < 5 * 60 * 1000) {
        continue;
      }
      const power = Math.max(Number(u.power) || 0, Number(existing?.power) || 0) || 100;
      const usdBalance = Math.max(Number(u.usd_balance) || 0, Number(existing?.usdBalance) || 0);
      const tokens = Math.max(Number(u.tokens) || 0, Number(existing?.tokens) || 0);
      const totalDepositedUsd = Math.max(Number(u.total_deposited_usd) || 0, Number(existing?.totalDepositedUsd) || 0);
      const totalWithdrawnUsd = Math.max(Number(u.total_withdrawn_usd) || 0, Number(existing?.totalWithdrawnUsd) || 0);
      const totalReinvestedUsd = Math.max(Number(u.total_reinvested_usd) || 0, Number(existing?.totalReinvestedUsd) || 0);
      const createdAt = (Number(u.created_at) > 0 && Number(existing?.createdAt) > 0)
        ? Math.min(Number(u.created_at), Number(existing.createdAt))
        : (Number(u.created_at) || Number(existing?.createdAt) || now);
      const agentExpiresAt = Math.max(Number(u.agent_expires_at) || 0, Number(existing?.agentExpiresAt) || 0);
      const agentStartedAt = Math.max(Number(u.agent_started_at) || 0, Number(existing?.agentStartedAt) || 0);
      const lastHarvestAt = Math.max(Number(u.last_harvest_at) || 0, Number(existing?.lastHarvestAt) || 0) || now;
      const isAgentActive = Boolean((u.is_agent_active || existing?.isAgentActive) && agentExpiresAt && agentExpiresAt > now);

      db.users[tgIdStr] = {
        ...(existing || {}),
        telegramId: tgIdStr,
        username: u.username || existing?.username || `user_${tgIdStr}`,
        fullName: u.full_name || existing?.fullName || `Miner #${tgIdStr.slice(-4)}`,
        usdBalance,
        tokens,
        power,
        isAgentActive,
        agentStartedAt,
        agentExpiresAt,
        lastHarvestAt,
        totalDepositedUsd,
        totalWithdrawnUsd,
        totalReinvestedUsd,
        referralCode: u.referral_code || existing?.referralCode || tgIdStr,
        referredBy: u.referred_by || existing?.referredBy || null,
        claimedTasks: existing?.claimedTasks || [],
        claimedChannelBonus: Boolean(existing?.claimedChannelBonus || power > 100 || totalDepositedUsd > 0),
        dailyAdsWatched: existing?.dailyAdsWatched || { date: new Date().toISOString().slice(0, 10), count: 0, lastWatchedAt: 0 },
        hasStartedBot: true,
        createdAt,
        lastSeenAt: existing?.lastSeenAt || createdAt,
        verifiedDepositNow: Math.max(Number(existing?.verifiedDepositNow) || 0, totalDepositedUsd),
        withdrawalUnlocked: Boolean(existing?.withdrawalUnlocked || totalDepositedUsd >= 3.0),
        _isHydrated: true,
        _isPlaceholder: false,
      };
      merged++;
    }
    return merged;
  } catch (err) {
    console.warn('[syncRecentUsersFromSupabase] Warning:', err.message);
    return 0;
  }
}

// Automated rolling backup of local database snapshot (keeps latest 5 backups)
export async function createAutomatedBackup(label = 'auto') {
  try {
    const backupDir = path.join(DATA_DIR, 'backups');
    if (!fs.existsSync(backupDir)) {
      await fs.promises.mkdir(backupDir, { recursive: true });
    }
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(backupDir, `database_${label}_${ts}.json`);
    const diskDb = { ...db };
    await fs.promises.writeFile(backupPath, JSON.stringify(diskDb));
    const files = (await fs.promises.readdir(backupDir))
      .filter(f => f.startsWith(`database_${label}_`) && f.endsWith('.json'))
      .sort();
    while (files.length > 5) {
      const oldest = files.shift();
      if (oldest) await fs.promises.unlink(path.join(backupDir, oldest)).catch(() => {});
    }
    return backupPath;
  } catch (e) {
    console.warn('[Backup] Automated backup warning:', e.message);
    return null;
  }
}

// In-flight hydration deduplication map
const inFlightHydrations = new Map();

// Per-user async mutex to prevent concurrent double-spend / balance race conditions
const userActionQueues = new Map();
export function withUserLock(telegramId, fn) {
  const key = String(telegramId || 'guest');
  const prev = userActionQueues.get(key) || Promise.resolve();
  const next = prev.then(fn, fn);
  userActionQueues.set(key, next);
  next.finally(() => {
    if (userActionQueues.get(key) === next) {
      userActionQueues.delete(key);
    }
  });
  return next;
}

// Resilient user loader that fetches from Supabase if not yet in memory cache
export async function ensureUser(telegramId) {
  const id = String(telegramId || 'guest');
  if (db.users[id] && db.users[id]._isHydrated) return db.users[id];
  if (inFlightHydrations.has(id)) {
    return inFlightHydrations.get(id);
  }

  const p = (async () => {
    let supabaseCheckSucceeded = false;
    try {
      if (isSupabaseConfigured() && /^\d{6,12}$/.test(id)) {
        let res = await supabase.from('users').select('*').eq('telegram_id', id).maybeSingle();
        if (res.error) {
          await new Promise(r => setTimeout(r, 250));
          res = await supabase.from('users').select('*').eq('telegram_id', id).maybeSingle();
        }
        if (res.error) {
          await new Promise(r => setTimeout(r, 600));
          res = await supabase.from('users').select('*').eq('telegram_id', id).maybeSingle();
        }
        const { data: u, error } = res;
        if (!error) {
          supabaseCheckSucceeded = true;
        }
        if (!error && u) {
          const now = Date.now();
          const existing = db.users[id] || {};
          const power = Math.max(Number(u.power) || 0, Number(existing.power) || 0) || 100;
          const totalDepositedUsd = Math.max(Number(u.total_deposited_usd) || 0, Number(existing.totalDepositedUsd) || 0);
          const usdBalance = Math.max(Number(u.usd_balance) || 0, Number(existing.usdBalance) || 0);
          let tokens = Math.max(Number(u.tokens) || 0, Number(existing.tokens) || 0);
          const totalWithdrawnUsd = Math.max(Number(u.total_withdrawn_usd) || 0, Number(existing.totalWithdrawnUsd) || 0);
          const totalReinvestedUsd = Math.max(Number(u.total_reinvested_usd) || 0, Number(existing.totalReinvestedUsd) || 0);
          const verifiedDepositNow = totalDepositedUsd;

          let agentStartedAt = Math.max(Number(u.agent_started_at) || 0, Number(existing.agentStartedAt) || 0);
          let agentExpiresAt = Math.max(Number(u.agent_expires_at) || 0, Number(existing.agentExpiresAt) || 0);
          let lastHarvestAt = Math.max(Number(u.last_harvest_at) || 0, Number(existing.lastHarvestAt) || 0) || now;
          let isAgentActive = Boolean((u.is_agent_active || existing.isAgentActive) && agentExpiresAt && agentExpiresAt > now);
          let harvestedExpired = false;

          // Harvest any uncollected tokens from an expired 6h mining session before clearing active state
          if (agentExpiresAt && agentExpiresAt <= now) {
            const effectiveEnd = Math.min(now, agentExpiresAt);
            if (effectiveEnd > lastHarvestAt) {
              const elapsedSeconds = Math.max(0, (effectiveEnd - lastHarvestAt) / 1000);
              const math = getEffectiveMath();
              const dailyTokensPerPower = math.DAILY_TOKENS_PER_POWER || (3000 / 30000);
              const tokensPerSecPerPower = dailyTokensPerPower / 86400;
              tokens += elapsedSeconds * power * tokensPerSecPerPower;
              harvestedExpired = true;
            }
            isAgentActive = false;
            agentExpiresAt = 0;
            agentStartedAt = 0;
            lastHarvestAt = now;
          } else if (!agentExpiresAt) {
            isAgentActive = false;
            agentExpiresAt = 0;
          }

          // Hydrate permanently claimed tasks from Supabase transactions so restarts never reset claims
          let dbClaimedTaskIds = [];
          try {
            const { data: taskTxRows } = await supabase
              .from('transactions')
              .select('type')
              .eq('telegram_id', id)
              .like('type', 'TASK_CLAIM:%');
            if (Array.isArray(taskTxRows)) {
              dbClaimedTaskIds = taskTxRows
                .map(row => String(row.type || '').replace('TASK_CLAIM:', '').trim())
                .filter(Boolean);
            }
          } catch (_) {}

          db.users[id] = {
            ...existing,
            telegramId: id,
            username: u.username || existing.username || `user_${id}`,
            fullName: u.full_name || existing.fullName || `Miner #${id.slice(-4)}`,
            usdBalance,
            tokens,
            power,
            isAgentActive,
            agentStartedAt,
            agentExpiresAt,
            lastHarvestAt,
            totalDepositedUsd,
            totalWithdrawnUsd,
            totalReinvestedUsd,
            referralCode: u.referral_code || existing.referralCode || id,
            referredBy: u.referred_by || existing.referredBy || null,
            claimedTasks: Array.from(new Set([
              ...(existing.claimedTasks || []),
              ...dbClaimedTaskIds,
              ...((db.tasks || []).filter(t => Array.isArray(t.deliveredUsers) && t.deliveredUsers.includes(id)).map(t => t.id))
            ])),
            claimedChannelBonus: Boolean(
              existing.claimedChannelBonus || 
              power > 100 || 
              totalDepositedUsd > 0
            ),
            dailyAdsWatched: existing.dailyAdsWatched || {
              date: new Date().toISOString().slice(0, 10),
              count: 0,
              lastWatchedAt: 0,
            },
            hasStartedBot: true,
            createdAt: (Number(u.created_at) > 0 && Number(existing.createdAt) > 0)
              ? Math.min(Number(u.created_at), Number(existing.createdAt))
              : (Number(u.created_at) || Number(existing.createdAt) || now),
            lastSeenAt: now,
            verifiedDepositNow,
            withdrawalUnlocked: verifiedDepositNow >= 3.0,
            _isHydrated: true,
            _isPlaceholder: false,
          };
          if (
            harvestedExpired ||
            power > (Number(u.power) || 0) ||
            tokens > (Number(u.tokens) || 0) ||
            usdBalance > (Number(u.usd_balance) || 0) ||
            totalReinvestedUsd > (Number(u.total_reinvested_usd) || 0) ||
            totalDepositedUsd > (Number(u.total_deposited_usd) || 0) ||
            isAgentActive !== Boolean(u.is_agent_active)
          ) {
            saveDb(db.users[id]);
          }
          return db.users[id];
        }
      } else {
        supabaseCheckSucceeded = true;
      }
    } catch (err) {
      console.warn(`[ensureUser] Hydration error for ${id}:`, err.message);
    }
    const user = getUser(id);
    if (supabaseCheckSucceeded) {
      user._isHydrated = true;
      user._isPlaceholder = false;
    }
    return user;
  })().finally(() => {
    inFlightHydrations.delete(id);
  });

  inFlightHydrations.set(id, p);
  return p;
}

export function getUser(telegramId) {
  const id = String(telegramId || 'guest');
  const math = getEffectiveMath();
  const now = Date.now();
  if (!db.users[id]) {
    db.users[id] = {
      telegramId: id,
      username: `user_${id}`,
      fullName: `Miner #${id.slice(-4)}`,
      usdBalance: 0.0,
      tokens: 0.0,
      power: math.STARTER_POWER || 100,
      isAgentActive: false,
      agentStartedAt: 0,
      agentExpiresAt: 0,
      lastHarvestAt: now,
      totalDepositedUsd: 0.0,
      totalWithdrawnUsd: 0.0,
      totalReinvestedUsd: 0.0,
      referralCode: id,
      referredBy: null,
      claimedChannelBonus: false,
      claimedTasks: [],
      dailyAdsWatched: {
        date: new Date().toISOString().slice(0, 10),
        count: 0,
        lastWatchedAt: 0,
      },
      hasStartedBot: /^\d{6,12}$/.test(id),
      createdAt: now,
      lastSeenAt: now,
      _isPlaceholder: true,
      _isHydrated: false,
    };
    // If real telegram user, trigger background hydration immediately
    if (isSupabaseConfigured() && /^\d{6,12}$/.test(id)) {
      ensureUser(id).catch(() => {});
    }
  } else {
    const user = db.users[id];
    user.lastSeenAt = now;
    if (!user.claimedTasks) user.claimedTasks = [];
    getDailyStoryStats(user);
    if (!user.dailyAdsWatched || typeof user.dailyAdsWatched !== 'object') {
      user.dailyAdsWatched = {
        date: new Date().toISOString().slice(0, 10),
        count: 0,
        lastWatchedAt: 0,
      };
    }
    const depTotal = Number(user.totalDepositedUsd) || 0;
    if (depTotal > 0 && (!user.verifiedDepositNow || user.verifiedDepositNow < depTotal)) {
      user.verifiedDepositNow = depTotal;
      if (depTotal >= 3.0) user.withdrawalUnlocked = true;
    }
    if (typeof user.hasStartedBot !== 'boolean') user.hasStartedBot = /^\d{6,12}$/.test(id);
    user.botBlocked = false;
    if (user.isAgentActive && !user.agentExpiresAt) {
      user.agentExpiresAt = (user.agentStartedAt || now) + math.SESSION_DURATION_MS;
    }
    // 6-Hour Session: If session elapsed, harvest accrued tokens and STOP mining until user taps START
    if (user.isAgentActive && user.agentExpiresAt && now >= user.agentExpiresAt) {
      harvestUserTokens(user);
      user.isAgentActive = false;
      user.agentExpiresAt = 0;
      user.lastHarvestAt = now;
      saveDb(user);
    }
  }
  return db.users[id];
}

export function getDailyAdStats(user) {
  const today = new Date().toISOString().slice(0, 10);
  if (!user.dailyAdsWatched || typeof user.dailyAdsWatched !== 'object' || user.dailyAdsWatched.date !== today) {
    user.dailyAdsWatched = {
      date: today,
      count: 0,
      lastWatchedAt: 0,
    };
  }
  return user.dailyAdsWatched;
}

export function getDailyStoryStats(user) {
  if (!user.dailyStory || typeof user.dailyStory !== 'object') {
    user.dailyStory = {
      status: 'IDLE', // 'IDLE' | 'PENDING' | 'CLAIMABLE'
      startedAt: 0,
      claimableAt: 0,
      lastClaimedAt: 0,
      totalClaimedCount: 0,
      totalEarnedUsd: 0,
      selectedTemplateId: null,
    };
  }
  const now = Date.now();
  if (user.dailyStory.status === 'PENDING' && Number(user.dailyStory.claimableAt) <= now) {
    user.dailyStory.status = 'CLAIMABLE';
  }
  return user.dailyStory;
}

export function calculateLiveTokens(user) {
  if (!user.isAgentActive || !user.agentExpiresAt) return 0;
  const math = getEffectiveMath();
  const now = Date.now();
  const effectiveEnd = Math.min(now, user.agentExpiresAt);
  const lastTime = user.lastHarvestAt || user.agentStartedAt || now;

  if (lastTime >= effectiveEnd) return 0;

  const elapsedSeconds = Math.max(0, (effectiveEnd - lastTime) / 1000);
  const dailyTokensPerPower = math.DAILY_TOKENS_PER_POWER || (3000 / 30000);
  const tokensPerSecPerPower = dailyTokensPerPower / 86400;
  return elapsedSeconds * (user.power || 100) * tokensPerSecPerPower;
}

export function harvestUserTokens(user) {
  const math = getEffectiveMath();
  const mined = calculateLiveTokens(user);
  user.tokens += mined;
  const now = Date.now();
  user.lastHarvestAt = now;
  const expiresAt = user.agentExpiresAt || ((user.agentStartedAt || now) + math.SESSION_DURATION_MS);
  // Stop session when time has expired
  if (user.agentExpiresAt && now >= user.agentExpiresAt) {
    user.isAgentActive = false;
    user.agentExpiresAt = 0;
  }
  saveDb(user);
  return mined;
}

// Admin Audit Logging
export function addAuditLog(action, details, adminUser = 'Admin') {
  if (!db.auditLogs) db.auditLogs = [];
  const entry = {
    id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    action,
    details,
    adminUser,
    timestamp: Date.now(),
  };
  db.auditLogs.unshift(entry);
  if (db.auditLogs.length > 500) {
    db.auditLogs = db.auditLogs.slice(0, 500);
  }
  saveDb();
  return entry;
}

// Admin User Adjustments
export function adjustUser(telegramId, { usdDelta = 0, tokensDelta = 0, powerDelta = 0, isAgentActive, resetSession }, adminUser = 'Admin') {
  const user = getUser(telegramId);
  harvestUserTokens(user);

  const prev = {
    usd: user.usdBalance,
    tokens: user.tokens,
    power: user.power,
  };

  if (usdDelta < 0 || tokensDelta < 0) {
    user._allowBalanceDecreaseUntil = Date.now() + 15000;
  }
  if (powerDelta < 0) {
    user._allowPowerDecreaseUntil = Date.now() + 15000;
  }

  if (usdDelta) user.usdBalance = Math.max(0, user.usdBalance + Number(usdDelta));
  if (tokensDelta) user.tokens = Math.max(0, user.tokens + Number(tokensDelta));
  if (powerDelta) user.power = Math.max(0, user.power + Number(powerDelta));

  if (typeof isAgentActive === 'boolean') {
    user.isAgentActive = isAgentActive;
  }

  if (resetSession) {
    const math = getEffectiveMath();
    const now = Date.now();
    user.isAgentActive = true;
    user.agentStartedAt = now;
    user.agentExpiresAt = now + math.SESSION_DURATION_MS;
    user.lastHarvestAt = now;
  }

  saveDb(user);
  syncUserImmediatelyToSupabase(user).catch(() => {});

  addAuditLog(
    'USER_ADJUST',
    `Adjusted user ${telegramId} (${user.username || 'unnamed'}): USD ${usdDelta >= 0 ? '+' : ''}${usdDelta}, Tokens ${tokensDelta >= 0 ? '+' : ''}${tokensDelta}, Power ${powerDelta >= 0 ? '+' : ''}${powerDelta}`,
    adminUser
  );

  return user;
}

export function banUser(telegramId, reason = 'Administrative Action', adminUser = 'Admin') {
  if (!db.bannedUsers) db.bannedUsers = {};
  db.bannedUsers[String(telegramId)] = {
    reason,
    bannedAt: Date.now(),
    adminUser,
  };
  addAuditLog('USER_BAN', `Banned user ${telegramId}: ${reason}`, adminUser);
  saveDb();
  return true;
}

export function unbanUser(telegramId, adminUser = 'Admin') {
  if (db.bannedUsers && db.bannedUsers[String(telegramId)]) {
    delete db.bannedUsers[String(telegramId)];
    addAuditLog('USER_UNBAN', `Unbanned user ${telegramId}`, adminUser);
    saveDb();
  }
  return true;
}

export function isUserBanned(telegramId) {
  return Boolean(db.bannedUsers && db.bannedUsers[String(telegramId)]);
}

export function deleteUser(telegramId, adminUser = 'Admin') {
  const id = String(telegramId);
  if (db.users[id]) {
    delete db.users[id];
    addAuditLog('USER_DELETE', `Deleted user ${id}`, adminUser);
    saveDb();
    return true;
  }
  return false;
}

export function harvestAll(adminUser = 'Admin') {
  let count = 0;
  let totalHarvested = 0;
  for (const user of Object.values(db.users)) {
    if (user.isAgentActive) {
      totalHarvested += harvestUserTokens(user);
      count++;
    }
  }
  addAuditLog('GLOBAL_HARVEST', `Harvested tokens for ${count} active miners (+${totalHarvested.toFixed(2)} tokens)`, adminUser);
  return { count, totalHarvested };
}


export function addScheduledBroadcast(job) {
  db.scheduledBroadcasts = db.scheduledBroadcasts || [];
  const newJob = {
    id: `sched_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    title: job.title || 'Untitled Broadcast',
    message: job.message || '',
    photoUrl: job.photoUrl || '',
    buttons: job.buttons || [],
    targetAudience: job.targetAudience || 'ALL',
    scheduledFor: Number(job.scheduledFor) || Date.now(),
    recurrence: job.recurrence || 'NONE',
    status: 'PENDING',
    createdAt: Date.now(),
    createdByUser: job.adminUser || 'Admin',
    lastExecutedAt: null,
    totalSent: 0,
    totalTargeted: 0,
  };
  db.scheduledBroadcasts.unshift(newJob);
  saveDb();
  return newJob;
}

export function cancelScheduledBroadcast(id) {
  db.scheduledBroadcasts = db.scheduledBroadcasts || [];
  const job = db.scheduledBroadcasts.find(j => j.id === id);
  if (job) {
    job.status = 'CANCELLED';
    saveDb();
    return true;
  }
  return false;
}

export function deleteScheduledBroadcast(id) {
  db.scheduledBroadcasts = db.scheduledBroadcasts || [];
  const idx = db.scheduledBroadcasts.findIndex(j => j.id === id);
  if (idx !== -1) {
    db.scheduledBroadcasts.splice(idx, 1);
    saveDb();
    return true;
  }
  return false;
}

export function recordBroadcastHistory(entry) {
  db.broadcastHistory = db.broadcastHistory || [];
  const record = {
    id: `bcast_${Date.now()}`,
    title: entry.title || 'Direct Broadcast',
    message: entry.message || '',
    photoUrl: entry.photoUrl || '',
    buttons: entry.buttons || [],
    targetAudience: entry.targetAudience || 'ALL',
    sentCount: entry.sentCount || 0,
    totalCount: entry.totalCount || 0,
    failedCount: entry.failedCount || 0,
    timestamp: Date.now(),
    adminUser: entry.adminUser || 'Admin',
  };
  db.broadcastHistory.unshift(record);
  if (db.broadcastHistory.length > 50) {
    db.broadcastHistory = db.broadcastHistory.slice(0, 50);
  }
  saveDb();
  return record;
}

export function executeGlobalAirdrop({ type, amount, targetAudience = 'ALL', adminUser = 'Admin' }) {
  const users = Object.values(db.users || {});
  let affectedCount = 0;
  const numAmount = parseFloat(amount) || 0;
  if (numAmount <= 0) return { affectedCount: 0 };

  for (const user of users) {
    if (targetAudience === 'ACTIVE_MINERS' && !user.isAgentActive) continue;
    if (targetAudience === 'PAID_DEPOSITORS' && (user.totalDepositedUsd || 0) <= 0) continue;
    
    if (type === 'POWER') {
      user.power = (user.power || 0) + Math.round(numAmount);
    } else if (type === 'USD') {
      user.usdBalance = (user.usdBalance || 0) + numAmount;
    }
    affectedCount++;
  }

  addAuditLog('GLOBAL_AIRDROP', `Airdropped ${numAmount} ${type} to ${affectedCount} miners (${targetAudience})`, adminUser);
  saveDb();
  return { affectedCount, amount: numAmount, type };
}

// Call init sync on module load
let _initDbPromise = initSupabaseSync();
export function ensureDbReady() {
  if (!_initDbPromise) {
    _initDbPromise = initSupabaseSync();
  }
  return _initDbPromise;
}

export { db };
