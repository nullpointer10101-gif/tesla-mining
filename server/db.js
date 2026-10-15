import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { AILAB_MATH } from './constants.js';
import { supabase, isSupabaseConfigured } from './supabase.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'database.json');

// Ensure data folder exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initial DB template
const defaultDb = {
  users: {
    '84789': {
      telegramId: '84789',
      username: 'VaheedVaheed',
      fullName: 'VAHEED VAHEED',
      usdBalance: 0.1519,
      tokens: 265.94757,
      power: 55915,
      isAgentActive: true,
      agentStartedAt: Date.now() - (14 * 3600 * 1000),
      lastHarvestAt: Date.now() - (2 * 3600 * 1000),
      totalDepositedUsd: 5.59,
      totalWithdrawnUsd: 0.0,
      totalReinvestedUsd: 0.0,
      referralCode: '84789',
      referredBy: null,
      createdAt: Date.now() - (7 * 86400 * 1000),
    },
  },
  deposits: [
    {
      id: 'dep_1',
      telegramId: '84789',
      network: 'USDT',
      amountCrypto: '5.00',
      amountUsd: 5.00,
      txHash: '0x3a89f9c7e124890...',
      status: 'CONFIRMED',
      timestamp: Date.now() - (3 * 86400 * 1000),
    },
  ],
  payouts: [],
  transactions: [
    {
      id: 'tx_1',
      telegramId: '84789',
      type: 'POWER_PURCHASE',
      amountUsd: 3.00,
      powerGained: 30000,
      timestamp: Date.now() - (3 * 86400 * 1000),
    },
    {
      id: 'tx_2',
      telegramId: '84789',
      type: 'POWER_PURCHASE',
      amountUsd: 2.00,
      powerGained: 20000,
      timestamp: Date.now() - (2 * 86400 * 1000),
    },
  ],
  referrals: [
    {
      id: 'ref_1',
      referrerId: '84789',
      referredId: '102938',
      name: 'VAHEED VAHEED',
      level: 1,
      commissionEarnedTokens: 1515,
      commissionEarnedUsd: 0.1515,
      joinedAt: Date.now() - (2 * 86400 * 1000),
    },
    {
      id: 'ref_2',
      referrerId: '84789',
      referredId: '102939',
      name: 'CryptoWhale_TON',
      level: 1,
      commissionEarnedTokens: 450,
      commissionEarnedUsd: 0.0450,
      joinedAt: Date.now() - (1 * 86400 * 1000),
    },
    {
      id: 'ref_3',
      referrerId: '84789',
      referredId: '102940',
      name: 'Alex Miner',
      level: 2,
      commissionEarnedTokens: 200,
      commissionEarnedUsd: 0.0200,
      joinedAt: Date.now() - (12 * 3600 * 1000),
    },
  ],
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
    },
    {
      id: 'task_join_tg',
      category: 'follow',
      title: 'Join official Telegram',
      rewardPower: 5000,
      icon: 'telegram',
      link: 'https://t.me/TeslaMiningPayouts',
      completed: false,
    },
    {
      id: 'task_follow_x',
      category: 'follow',
      title: 'Follow on X (Twitter)',
      rewardPower: 5000,
      icon: 'x',
      link: 'https://x.com/NeuronFarm',
      completed: false,
    },
    {
      id: 'task_invite_3',
      category: 'referral',
      title: 'Invite 3 Friends',
      rewardPower: 15000,
      icon: 'friends',
      target: 3,
      current: 2,
      completed: false,
    },
    {
      id: 'task_invite_10',
      category: 'referral',
      title: 'Invite 10 Friends',
      rewardPower: 50000,
      icon: 'friends',
      target: 10,
      current: 2,
      completed: false,
    },
  ],
};

let db = { ...defaultDb };

// Load if local JSON exists
if (fs.existsSync(DB_PATH)) {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    db = JSON.parse(raw);
  } catch (e) {
    console.error('Error loading DB, initializing default:', e.message);
  }
} else {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

// Hydrate from Supabase if configured
export async function initSupabaseSync() {
  if (!isSupabaseConfigured()) return;
  try {
    const { data: users, error } = await supabase.from('users').select('*');
    if (!error && users && users.length > 0) {
      for (const u of users) {
        db.users[u.telegram_id] = {
          telegramId: u.telegram_id,
          username: u.username,
          fullName: u.full_name,
          usdBalance: Number(u.usd_balance) || 0,
          tokens: Number(u.tokens) || 0,
          power: Number(u.power) || 10000,
          isAgentActive: Boolean(u.is_agent_active),
          agentStartedAt: Number(u.agent_started_at) || Date.now(),
          agentExpiresAt: Number(u.agent_expires_at) || (Date.now() + AILAB_MATH.SESSION_DURATION_MS),
          lastHarvestAt: Number(u.last_harvest_at) || Date.now(),
          totalDepositedUsd: Number(u.total_deposited_usd) || 0,
          totalWithdrawnUsd: Number(u.total_withdrawn_usd) || 0,
          totalReinvestedUsd: Number(u.total_reinvested_usd) || 0,
          referralCode: u.referral_code || u.telegram_id,
          referredBy: u.referred_by || null,
          createdAt: Number(u.created_at) || Date.now(),
        };
      }
      console.log(`[Supabase] Loaded ${users.length} users into cache.`);
    }
  } catch (err) {
    console.warn('[Supabase] Initial sync notice:', err.message);
  }
}

let saveTimeout = null;
export function saveDb(targetUser = null) {
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(async () => {
    try {
      fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));

      // Async write-through to Supabase if configured
      if (isSupabaseConfigured()) {
        const usersToSync = targetUser ? [targetUser] : Object.values(db.users);
        const rows = usersToSync.map(u => ({
          telegram_id: String(u.telegramId),
          username: u.username || null,
          full_name: u.fullName || null,
          usd_balance: u.usdBalance,
          tokens: u.tokens,
          power: u.power,
          is_agent_active: u.isAgentActive,
          agent_started_at: u.agentStartedAt,
          agent_expires_at: u.agentExpiresAt,
          last_harvest_at: u.lastHarvestAt,
          total_deposited_usd: u.totalDepositedUsd,
          total_withdrawn_usd: u.totalWithdrawnUsd,
          total_reinvested_usd: u.totalReinvestedUsd,
          referral_code: u.referralCode,
          referred_by: u.referredBy,
          created_at: u.createdAt,
        }));

        await supabase.from('users').upsert(rows, { onConflict: 'telegram_id' });
      }
    } catch (e) {
      console.error('Failed to save DB:', e.message);
    }
  }, 100);
}

export function getUser(telegramId) {
  const id = String(telegramId || '84789');
  if (!db.users[id]) {
    const now = Date.now();
    const isMock = id === '84789';
    db.users[id] = {
      telegramId: id,
      username: `user_${id}`,
      fullName: `Miner #${id.slice(-4)}`,
      usdBalance: isMock ? 0.1519 : 0.0,
      tokens: isMock ? 268.77293 : 0.0,
      power: isMock ? 55915 : 10000, // 10,000 starter power (free miner)
      isAgentActive: true,
      agentStartedAt: now,
      agentExpiresAt: now + AILAB_MATH.SESSION_DURATION_MS,
      lastHarvestAt: now,
      totalDepositedUsd: 0.0,
      totalWithdrawnUsd: 0.0,
      totalReinvestedUsd: 0.0,
      referralCode: id,
      referredBy: null,
      createdAt: now,
    };
    saveDb(db.users[id]);
  } else {
    const user = db.users[id];
    if (!user.agentExpiresAt) {
      user.agentExpiresAt = (user.agentStartedAt || Date.now()) + AILAB_MATH.SESSION_DURATION_MS;
    }
    if (user.isAgentActive && Date.now() >= user.agentExpiresAt) {
      harvestUserTokens(user);
      user.isAgentActive = false;
      saveDb(user);
    }
  }
  return db.users[id];
}

export function calculateLiveTokens(user) {
  if (!user.isAgentActive) return 0;
  const now = Date.now();
  const expiresAt = user.agentExpiresAt || (user.agentStartedAt + AILAB_MATH.SESSION_DURATION_MS);
  const effectiveEnd = Math.min(now, expiresAt);
  const lastTime = user.lastHarvestAt || user.agentStartedAt || now;

  if (lastTime >= effectiveEnd) return 0;

  const elapsedSeconds = Math.max(0, (effectiveEnd - lastTime) / 1000);
  return elapsedSeconds * user.power * AILAB_MATH.TOKENS_PER_SECOND_PER_POWER;
}

export function harvestUserTokens(user) {
  if (!user.isAgentActive) return 0;
  const mined = calculateLiveTokens(user);
  user.tokens += mined;
  user.lastHarvestAt = Date.now();
  const expiresAt = user.agentExpiresAt || (user.agentStartedAt + AILAB_MATH.SESSION_DURATION_MS);
  if (Date.now() >= expiresAt) {
    user.isAgentActive = false;
  }
  saveDb(user);
  return mined;
}

// Call init sync on module load
initSupabaseSync();

export { db };
