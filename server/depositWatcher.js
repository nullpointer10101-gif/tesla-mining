import { db, saveDb, getUser, ensureUser, getEffectiveMath, syncDepositToSupabase, syncUserImmediatelyToSupabase, isUserBanned } from './db.js';
import { supabase, isSupabaseConfigured } from './supabase.js';
import { AILAB_MATH } from './constants.js';
import { sendDepositNotification, sendAdminDepositNotification } from './bot.js';

// Status and telemetry for Deposit Watcher
export const watcherState = {
  isRunning: false,
  pollIntervalMs: 120000, // 2 min idle polling (boosts to 30s for 5 min when a user is actively depositing)
  lastScanTimestamp: null,
  totalScansCompleted: 0,
  totalAutoDetected: 0,
  totalAutoVolumeUsd: 0,
  lastDetectedTx: null,
  activeNetworks: ['TON', 'BSC_BEP20', 'TRON_TRC20', 'SOLANA', 'BASE'],
  recentLogs: [],
};
let lastDepositActivityAt = 0;

export function notifyDepositActivity() {
  lastDepositActivityAt = Date.now();
}

// Real-time TON / GRAM USD market rate with 5-minute cache
let cachedTonPrice = 1.25;
let lastTonPriceFetch = 0;
let cachedEthPrice = 3000;
let lastEthPriceFetch = 0;
let cachedSolPrice = 180;
let lastSolPriceFetch = 0;

async function fetchCoinGeckoUsdPrice(coinId, fallback) {
  try {
    const res = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${coinId}&vs_currencies=usd`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = await res.json();
      const price = data?.[coinId]?.usd;
      if (price && typeof price === 'number' && price > 0) {
        return Number(price.toFixed(4));
      }
    }
  } catch (err) {
    // Keep cached price on network failure
  }
  return fallback;
}

export async function getLiveTonPrice() {
  const now = Date.now();
  if (now - lastTonPriceFetch < 5 * 60 * 1000 && cachedTonPrice > 0) {
    return cachedTonPrice;
  }
  const price = await fetchCoinGeckoUsdPrice('the-open-network', cachedTonPrice);
  if (price !== cachedTonPrice) {
    cachedTonPrice = price;
    lastTonPriceFetch = now;
  }
  return cachedTonPrice;
}

export async function getLiveEthPrice() {
  const now = Date.now();
  if (now - lastEthPriceFetch < 5 * 60 * 1000 && cachedEthPrice > 0) {
    return cachedEthPrice;
  }
  const price = await fetchCoinGeckoUsdPrice('ethereum', cachedEthPrice);
  if (price !== cachedEthPrice) {
    cachedEthPrice = price;
    lastEthPriceFetch = now;
  }
  return cachedEthPrice;
}

export async function getLiveSolPrice() {
  const now = Date.now();
  if (now - lastSolPriceFetch < 5 * 60 * 1000 && cachedSolPrice > 0) {
    return cachedSolPrice;
  }
  const price = await fetchCoinGeckoUsdPrice('solana', cachedSolPrice);
  if (price !== cachedSolPrice) {
    cachedSolPrice = price;
    lastSolPriceFetch = now;
  }
  return cachedSolPrice;
}

// Active user deposit intents (zero hash, zero memo needed)
export const activeDepositIntents = [];

// ============================================================================
// GLOBAL IN-MEMORY PROCESSING LOCK
// Prevents race conditions where two concurrent scanner cycles both pass the
// "already credited?" DB check before either has finished writing.
// Once a txHash is added here, no other concurrent call can process it.
// ============================================================================
const _processingTxHashes = new Set();


export function initWalletMapping() {
  if (!db.walletToUser) db.walletToUser = {};
  for (const dep of (db.deposits || [])) {
    if (dep.senderAddress && dep.telegramId) {
      const s = String(dep.senderAddress).trim();
      db.walletToUser[s] = String(dep.telegramId);
      db.walletToUser[s.toLowerCase()] = String(dep.telegramId);
    }
  }
}

export function registerDepositIntent(telegramId, networkId, amountUsd) {
  const tid = String(telegramId);
  const now = Date.now();
  if (!db.depositIntents) db.depositIntents = [];
  // Retain active intents for 24 hours (86,400,000 ms)
  const active = db.depositIntents.filter(i => (now - i.timestamp) < 24 * 60 * 60 * 1000 && i.telegramId !== tid);
  active.push({
    telegramId: tid,
    networkId: networkId || 'GRAM',
    amountUsd: parseFloat(amountUsd || 5.0),
    timestamp: now,
  });
  db.depositIntents = active;
  saveDb();
  logWatcher(`Active deposit session: User ${tid} depositing ~$${amountUsd} on ${networkId} (Persistent 24h)`);
  return true;
}

export function findMatchingIntent(networkId, detectedAmountUsd = 0) {
  const now = Date.now();
  if (!db.depositIntents) db.depositIntents = [];
  let bestMatchIndex = -1;
  let smallestDiff = Infinity;

  for (let i = db.depositIntents.length - 1; i >= 0; i--) {
    const intent = db.depositIntents[i];
    // Active session within last 24 hours
    if (now - intent.timestamp > 24 * 60 * 60 * 1000) continue;

    const isNetworkMatch = intent.networkId === networkId ||
      (['USDT_BEP20', 'BNB'].includes(networkId) && ['USDT_BEP20', 'BNB'].includes(intent.networkId)) ||
      (['USDT_TRC20', 'TRX'].includes(networkId) && ['USDT_TRC20', 'TRX'].includes(intent.networkId)) ||
      (['GRAM', 'TON'].includes(networkId) && ['GRAM', 'TON'].includes(intent.networkId)) ||
      (['SOL', 'SOLANA'].includes(networkId) && ['SOL', 'SOLANA'].includes(intent.networkId)) ||
      (['BASE', 'ETH', 'ETH_ERC20', 'USDT_ERC20', 'USDC_ERC20'].includes(networkId) && ['BASE', 'ETH', 'ETH_ERC20', 'USDT_ERC20', 'USDC_ERC20'].includes(intent.networkId));

    if (!isNetworkMatch) continue;

    const expected = Number(intent.amountUsd) || 0;
    const diff = Math.abs(expected - detectedAmountUsd);

    // Compatible if within 35% tolerance or $1.50 difference
    const isAmountCompatible = expected === 0 || detectedAmountUsd === 0 || diff <= Math.max(1.5, expected * 0.35);

    if (isAmountCompatible && diff < smallestDiff) {
      smallestDiff = diff;
      bestMatchIndex = i;
    }
  }

  if (bestMatchIndex > -1) {
    const matched = db.depositIntents[bestMatchIndex];
    db.depositIntents.splice(bestMatchIndex, 1);
    saveDb();
    return matched.telegramId;
  }

  // Fallback: ONLY if exactly 1 intent exists on this network within 2 hours
  const sameNetworkIntents = db.depositIntents.filter(i => 
    (now - i.timestamp) < 2 * 60 * 60 * 1000 &&
    (i.networkId === networkId || (['GRAM', 'TON'].includes(networkId) && ['GRAM', 'TON'].includes(i.networkId)))
  );

  if (sameNetworkIntents.length === 1) {
    const matched = sameNetworkIntents[0];
    const idx = db.depositIntents.indexOf(matched);
    if (idx > -1) {
      db.depositIntents.splice(idx, 1);
      saveDb();
    }
    return matched.telegramId;
  }

  return null;
}

function logWatcher(msg, level = 'info') {
  const time = new Date().toLocaleTimeString();
  const entry = `[${time}] [DepositWatcher] ${msg}`;
  console.log(entry);
  watcherState.recentLogs.unshift({ timestamp: Date.now(), message: msg, level });
  if (watcherState.recentLogs.length > 50) {
    watcherState.recentLogs.pop();
  }
}

// Master deposit wallets configured in system
export function getMasterWallets() {
  const math = getEffectiveMath();
  return {
    TON: math.MASTER_WALLETS?.TON || AILAB_MATH.MASTER_WALLETS?.TON || 'UQA64uUd0dZ1J1ywxethYliOPj0WEMPAE15N5zq73IamtcW6',
    BSC: (math.MASTER_WALLETS?.BSC || AILAB_MATH.MASTER_WALLETS?.BSC || '0x29eAB5c1565E2C1e8e03981D2BDEdeE873aa7910').toLowerCase(),
    TRON: math.MASTER_WALLETS?.TRON || AILAB_MATH.MASTER_WALLETS?.TRON || 'TY5nbCJXr6odDsXa1gE5uJv2ikDHvtPU2z',
    SOLANA: 'Bpq8Z5oYmXMvu33aLGC8M9dBrj9AdX8qXZxXgtzYnXT2',
    BASE: (math.MASTER_WALLETS?.BASE || AILAB_MATH.MASTER_WALLETS?.BASE || '0x29eAB5c1565E2C1e8e03981D2BDEdeE873aa7910').toLowerCase(),
  };
}

/**
 * Core function to credit a verified deposit to a user.
 * Guarantees zero double-spending, updates balance & mining power,
 * processes referral bonuses, records deposit, and notifies Telegram bot.
 */
export async function creditUserDeposit({
  telegramId,
  networkId,
  amountUsd,
  txHash,
  senderAddress = '',
  isAuto = false,
  note = '',
  backfillOnly = false, // When true: inserts deposit record ONLY — does NOT add power/balance (for ledger reconciliation)
}) {
  const cleanTx = (txHash || '').trim();
  const amount = parseFloat(amountUsd);

  if (isNaN(amount) || amount <= 0) {
    throw new Error('Invalid deposit amount');
  }

  // ── LAYER 1: In-memory processing lock (race-condition guard) ─────────────
  // Prevents two concurrent scanner cycles from crediting the same tx at once.
  if (cleanTx) {
    const lockKey = cleanTx.toLowerCase();
    if (_processingTxHashes.has(lockKey)) {
      throw new Error(`Transaction ${cleanTx.slice(0, 10)}... is already being processed (concurrent request rejected)`);
    }
    _processingTxHashes.add(lockKey);
  }

  try {

  // ── LAYER 2: DB & Supabase cross-instance double-spend prevention ─────────
  if (cleanTx) {
    const existing = (db.deposits || []).find(
      d => d.txHash && d.txHash.toLowerCase() === cleanTx.toLowerCase()
    );
    if (existing) {
      throw new Error(`Transaction ${cleanTx.slice(0, 10)}... has already been credited!`);
    }

    if (isSupabaseConfigured()) {
      try {
        const { data: remoteDep } = await supabase
          .from('deposits')
          .select('id, tx_hash')
          .eq('tx_hash', cleanTx)
          .maybeSingle();
        if (remoteDep) {
          throw new Error(`Transaction ${cleanTx.slice(0, 10)}... has already been credited in Supabase!`);
        }
      } catch (err) {
        if (err.message && err.message.includes('already been credited')) throw err;
      }
    }
  }

  // Reject deposits for banned users
  if (telegramId && isUserBanned(telegramId)) {
    throw new Error(`User ${telegramId} is banned. Deposit rejected.`);
  }

  // BACKFILL-ONLY MODE: Create deposit record without crediting user balance/power.
  // Use this when a user was already credited manually but the deposit record is missing.
  if (backfillOnly) {
    const user = await ensureUser(String(telegramId));
    const math = getEffectiveMath();
    const powerPerUsd = math.POWER_PER_USD || 10000;
    const powerGained = Math.floor(amount * powerPerUsd);
    const generatedTx = cleanTx || `backfill_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const depositRecord = {
      id: `dep_bf_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      telegramId: String(user.telegramId),
      network: networkId || 'TON',
      amountUsd: amount,
      powerGained: powerGained,
      txHash: generatedTx,
      senderAddress: senderAddress || null,
      status: 'CONFIRMED',
      isAuto: false,
      note: note || 'Backfill: deposit record reconciled (user already credited)',
      timestamp: Date.now(),
    };
    db.deposits.push(depositRecord);
    saveDb();
    await syncDepositToSupabase(depositRecord);
    logWatcher(`📋 Backfill: Created deposit record $${amount.toFixed(2)} for User ${telegramId} [${networkId}] — balance/power NOT changed.`);
    return { success: true, depositRecord, user, powerGained: 0, referralBonusGiven: false };
  }

  const user = await ensureUser(String(telegramId));
  const math = getEffectiveMath();
  const powerPerUsd = math.POWER_PER_USD || 10000;
  let powerGained = Math.floor(amount * powerPerUsd);

  // Exclusive condition unlock for user 6831818519: deposit 20 USDT, get 30 USDT, unlock future withdrawals and full 300,000 GH/s power
  if (String(user.telegramId) === '6831818519' && amount >= 20.00 && !user.withdrawalUnlocked) {
    user.withdrawalUnlocked = true;
    const bonusUsd = 10.00;
    const bonusPower = Math.floor(bonusUsd * powerPerUsd); // +100,000 GH/s extra power for the $10 bonus
    powerGained += bonusPower; // Total power gained: 300,000 GH/s for $30 total added
    user.usdBalance = Number(((user.usdBalance || 0) + bonusUsd).toFixed(4));
    user.totalDepositedUsd = Number(((user.totalDepositedUsd || 0) + bonusUsd).toFixed(4));
    note = (note ? note + ' | ' : '') + 'Special Verification Promo: +$10 USDT Bonus Added ($30 total credited) & +100,000 GH/s Bonus Power (+300,000 GH/s Total) & Future Withdrawals Permanently Unlocked';
    logWatcher(`🎉 User 6831818519 deposited >= $20 USDT! Credited +$10 bonus ($30 total), +100,000 GH/s extra power (300,000 GH/s total) and unlocked future withdrawals.`);
  }

  // Credit mining power and record deposit volume
  user.totalDepositedUsd = Number(((user.totalDepositedUsd || 0) + amount).toFixed(4));
  user.power = (user.power || 100) + powerGained;

  // Instant promotional cashback bonus (credited to liquid balance)
  let instantBonus = 0;
  if (amount >= 100) instantBonus = 40.00;
  else if (amount >= 50) instantBonus = 20.00;
  else if (amount >= 35) instantBonus = 10.00;
  else if (amount >= 15) instantBonus = 5.00;
  else if (amount >= 10) instantBonus = 2.00;
  else if (amount >= 5) instantBonus = 0.75;
  else if (amount >= 3) instantBonus = 0.30;
  else if (amount >= 1) instantBonus = 0.10;

  if (instantBonus > 0) {
    user.usdBalance = Number(((user.usdBalance || 0) + instantBonus).toFixed(4));
  }
  // Track deposit verification timestamps; unlock is dynamically enforced via 2x rule ($5 min base)
  const nowMs = Date.now();
  user.verifiedDepositNow = Number(((user.verifiedDepositNow || 0) + amount).toFixed(4));
  user.verifiedDepositAt = nowMs;
  user.withdrawalUnlocked = false;

  // Multi-tier referral commissions on EVERY deposit (15% L1, 7% L2, 2% L3)
  let referralBonusGiven = false;
  if (user.referredBy) {
    if (!db.referrals) db.referrals = [];
    const isFirstDeposit = Number(user.totalDepositedUsd) === Number(amount);

    // Level 1 Referrer (15%)
    const ref1Id = String(user.referredBy).trim();
    let ref1User = db.users[ref1Id];
    if (!ref1User) {
      ref1User = Object.values(db.users || {}).find(
        u => u.referralCode === ref1Id || String(u.telegramId) === ref1Id
      );
    }

    if (ref1User && String(ref1User.telegramId) !== String(user.telegramId)) {
      const actualRef1Id = String(ref1User.telegramId);
      const l1Percent = math.REFERRAL_TIERS?.[0]?.percent || 15;
      const l1Comm = Number((amount * (l1Percent / 100)).toFixed(4));
      
      ref1User.usdBalance = Number(((ref1User.usdBalance || 0) + l1Comm).toFixed(4));
      
      if (isFirstDeposit) {
        ref1User.power = (ref1User.power || 100) + (math.REFERRAL_FIRST_DEPOSIT_POWER || 3000);
      }
      
      // Update db.referrals record
      let ref1Record = db.referrals.find(
        r => String(r.referrerId) === actualRef1Id && String(r.referredId) === String(user.telegramId)
      );
      if (!ref1Record) {
        ref1Record = {
          id: `ref_${user.telegramId}`,
          referrerId: actualRef1Id,
          referredId: String(user.telegramId),
          name: user.fullName || user.username || `Miner #${String(user.telegramId).slice(-4)}`,
          level: 1,
          commissionEarnedTokens: 0,
          commissionEarnedUsd: 0.0,
          verified: true,
          joinedAt: user.createdAt || Date.now(),
        };
        db.referrals.push(ref1Record);
      }
      ref1Record.commissionEarnedUsd = Number(((ref1Record.commissionEarnedUsd || 0) + l1Comm).toFixed(4));
      ref1Record.commissionEarnedTokens = Math.floor(ref1Record.commissionEarnedUsd * 10000);
      ref1Record.verified = true;
      ref1Record.isPaid = true;

      saveDb(ref1User);
      if (isSupabaseConfigured()) {
        syncUserImmediatelyToSupabase(ref1User).catch(() => {});
      }
      referralBonusGiven = true;
      logWatcher(`Level 1 Referrer ${actualRef1Id} awarded 15% commission ($${l1Comm} USD)${isFirstDeposit ? ` and first-deposit bonus +${math.REFERRAL_FIRST_DEPOSIT_POWER || 3000} GH/s` : ''}`);

      // Level 2 Referrer (7%)
      if (ref1User.referredBy) {
        const ref2Id = String(ref1User.referredBy).trim();
        let ref2User = db.users[ref2Id];
        if (!ref2User) {
          ref2User = Object.values(db.users || {}).find(
            u => u.referralCode === ref2Id || String(u.telegramId) === ref2Id
          );
        }
        if (ref2User && String(ref2User.telegramId) !== String(user.telegramId)) {
          const actualRef2Id = String(ref2User.telegramId);
          const l2Percent = math.REFERRAL_TIERS?.[1]?.percent || 7;
          const l2Comm = Number((amount * (l2Percent / 100)).toFixed(4));
          ref2User.usdBalance = Number(((ref2User.usdBalance || 0) + l2Comm).toFixed(4));

          let ref2Record = db.referrals.find(
            r => String(r.referrerId) === actualRef2Id && String(r.referredId) === String(user.telegramId)
          );
          if (!ref2Record) {
            ref2Record = {
              id: `ref_l2_${user.telegramId}`,
              referrerId: actualRef2Id,
              referredId: String(user.telegramId),
              name: user.fullName || user.username || `Miner #${String(user.telegramId).slice(-4)}`,
              level: 2,
              commissionEarnedTokens: 0,
              commissionEarnedUsd: 0.0,
              verified: true,
              joinedAt: user.createdAt || Date.now(),
            };
            db.referrals.push(ref2Record);
          }
          ref2Record.commissionEarnedUsd = Number(((ref2Record.commissionEarnedUsd || 0) + l2Comm).toFixed(4));
          ref2Record.commissionEarnedTokens = Math.floor(ref2Record.commissionEarnedUsd * 10000);
          ref2Record.verified = true;
          ref2Record.isPaid = true;

          saveDb(ref2User);
          if (isSupabaseConfigured()) {
            syncUserImmediatelyToSupabase(ref2User).catch(() => {});
          }
          logWatcher(`Level 2 Referrer ${actualRef2Id} awarded 7% commission ($${l2Comm} USD)`);

          // Level 3 Referrer (2%)
          if (ref2User.referredBy) {
            const ref3Id = String(ref2User.referredBy).trim();
            let ref3User = db.users[ref3Id];
            if (!ref3User) {
              ref3User = Object.values(db.users || {}).find(
                u => u.referralCode === ref3Id || String(u.telegramId) === ref3Id
              );
            }
            if (ref3User && String(ref3User.telegramId) !== String(user.telegramId)) {
              const actualRef3Id = String(ref3User.telegramId);
              const l3Percent = math.REFERRAL_TIERS?.[2]?.percent || 2;
              const l3Comm = Number((amount * (l3Percent / 100)).toFixed(4));
              ref3User.usdBalance = Number(((ref3User.usdBalance || 0) + l3Comm).toFixed(4));

              let ref3Record = db.referrals.find(
                r => String(r.referrerId) === actualRef3Id && String(r.referredId) === String(user.telegramId)
              );
              if (!ref3Record) {
                ref3Record = {
                  id: `ref_l3_${user.telegramId}`,
                  referrerId: actualRef3Id,
                  referredId: String(user.telegramId),
                  name: user.fullName || user.username || `Miner #${String(user.telegramId).slice(-4)}`,
                  level: 3,
                  commissionEarnedTokens: 0,
                  commissionEarnedUsd: 0.0,
                  verified: true,
                  joinedAt: user.createdAt || Date.now(),
                };
                db.referrals.push(ref3Record);
              }
              ref3Record.commissionEarnedUsd = Number(((ref3Record.commissionEarnedUsd || 0) + l3Comm).toFixed(4));
              ref3Record.commissionEarnedTokens = Math.floor(ref3Record.commissionEarnedUsd * 10000);
              ref3Record.verified = true;
              ref3Record.isPaid = true;

              saveDb(ref3User);
              if (isSupabaseConfigured()) {
                syncUserImmediatelyToSupabase(ref3User).catch(() => {});
              }
              logWatcher(`Level 3 Referrer ${actualRef3Id} awarded 2% commission ($${l3Comm} USD)`);
            }
          }
        }
      }
    }
  }

  const generatedTx = cleanTx || `0xauto_${Date.now()}_${Math.random().toString(16).substring(2, 8)}`;

  const depositRecord = {
    id: `dep_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    telegramId: String(user.telegramId),
    network: networkId || 'TON',
    amountUsd: amount,
    powerGained: powerGained,
    txHash: generatedTx,
    senderAddress: senderAddress || null,
    status: 'CONFIRMED',
    isAuto: Boolean(isAuto),
    note: note || (isAuto ? 'Auto-detected on blockchain' : 'Instant verified'),
    timestamp: Date.now(),
  };

  // ── LAYER 3: Final synchronous re-check before writing ────────────────────
  // Re-check after all async awaits (referral processing etc.) to catch any
  // concurrent write that slipped through during the async gaps above.
  if (cleanTx) {
    const finalCheck = db.deposits.find(
      d => d.txHash && d.txHash.toLowerCase() === cleanTx.toLowerCase()
    );
    if (finalCheck) {
      throw new Error(`Transaction ${cleanTx.slice(0, 10)}... was credited by a concurrent process — duplicate blocked.`);
    }
  }

  db.deposits.push(depositRecord);
  saveDb(user);
  await syncDepositToSupabase(depositRecord);
  await syncUserImmediatelyToSupabase(user);

  // Record verified deposit in db.transactions & Supabase transactions table
  const txRecord = {
    id: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    telegram_id: String(user.telegramId),
    type: 'DEPOSIT',
    amount_usd: amount,
    tokens_sold: null,
    usd_gained: amount,
    power_gained: powerGained,
    bonus_power: 0,
    created_at: Date.now(),
  };
  if (!db.transactions) db.transactions = [];
  db.transactions.unshift(txRecord);
  if (isSupabaseConfigured()) {
    try {
      await supabase.from('transactions').upsert(txRecord, { onConflict: 'id' });
    } catch (_) {}
  }

  // Update watcher telemetry
  if (isAuto) {
    watcherState.totalAutoDetected += 1;
    watcherState.totalAutoVolumeUsd = Number((watcherState.totalAutoVolumeUsd + amount).toFixed(2));
    watcherState.lastDetectedTx = depositRecord;
  }

  logWatcher(`✅ Successfully credited $${amount.toFixed(2)} USD (+${powerGained.toLocaleString()} GH/s) to User ${telegramId} [${networkId}]`);

  // Dispatch live notification to user via Telegram Bot
  try {
    await sendDepositNotification(user.telegramId, amount, powerGained, generatedTx, networkId);
  } catch (err) {
    console.warn(`[DepositWatcher] Telegram user notification failed:`, err.message);
  }

  // Dispatch live notification to Admin via Telegram Bot
  try {
    await sendAdminDepositNotification({
      telegramId: user.telegramId,
      fullName: user.fullName,
      username: user.username,
      amountUsd: amount,
      cryptoAmount: depositRecord?.cryptoAmount || null,
      cryptoSymbol: depositRecord?.cryptoSymbol || networkId,
      powerGained: powerGained,
      instantBonus: instantBonus,
      newPower: user.power,
      newUsdBalance: user.usdBalance,
      totalDepositedUsd: user.totalDepositedUsd,
      withdrawalUnlocked: user.withdrawalUnlocked,
      txHash: generatedTx,
      networkId: networkId,
      creditedItem: `+${Number(powerGained).toLocaleString()} GH/s Mining Power`,
      clientIp: isAuto ? 'Auto-Watcher (On-Chain)' : 'API Deposit Verify',
      note: note || (isAuto ? 'Auto-detected on blockchain' : 'Instant verified deposit'),
    });
  } catch (err) {
    console.warn(`[DepositWatcher] Telegram admin notification failed:`, err.message);
  }

  return {
    success: true,
    depositRecord,
    user,
    powerGained,
    referralBonusGiven,
  };

  } finally {
    // Always release the processing lock so future legitimate deposits can be processed
    if (cleanTx) {
      _processingTxHashes.delete(cleanTx.toLowerCase());
    }
  }
}

// ============================================================================
// 1. TON BLOCKCHAIN SCANNER (Toncenter / TonAPI)
// ============================================================================
async function scanTonTransactions() {
  const masterWallets = getMasterWallets();
  const address = masterWallets.TON;
  if (!address || address.length < 10) return 0;

  let creditedCount = 0;
  try {
    // Query Toncenter public API
    const res = await fetch(`https://toncenter.com/api/v2/getTransactions?address=${encodeURIComponent(address)}&limit=25`, {
      headers: { 'Accept': 'application/json' },
    });

    if (!res.ok) {
      // Graceful fallback without throwing
      return 0;
    }

    const data = await res.json();
    if (!data.ok || !Array.isArray(data.result)) {
      return 0;
    }

    const txs = data.result;
    for (const tx of txs) {
      const inMsg = tx.in_msg;
      if (!inMsg) continue;

      // Extract transaction hash
      const txHash = tx.transaction_id?.hash;
      if (!txHash) continue;

      // Check if already in DB
      const alreadyCredited = db.deposits.some(
        d => d.txHash && d.txHash.toLowerCase() === txHash.toLowerCase()
      );
      if (alreadyCredited) continue;

      // Incoming value in nanotons (1 TON = 1e9 nanotons)
      const nanoTons = parseFloat(inMsg.value || 0);
      if (nanoTons <= 0) continue;
      const tonAmount = nanoTons / 1e9;

      // Check message comment / memo
      let comment = '';
      if (inMsg.message) {
        comment = inMsg.message.trim();
      } else if (inMsg.decoded_body?.text) {
        comment = inMsg.decoded_body.text.trim();
      }

      // Match telegramId in comment, bound wallet, or active intent
      let matchedUserId = null;
      if (!matchedUserId && inMsg.source) {
        const src = String(inMsg.source).trim();
        const bound = db.walletToUser?.[src] || db.walletToUser?.[src.toLowerCase()];
        if (bound && db.users[bound]) {
          matchedUserId = bound;
          logWatcher(`[TON Watcher] Matched incoming transfer from ${src} to known miner ${matchedUserId}`);
        }
      }
      if (comment) {
        const match = comment.match(/\d{5,12}/);
        if (match) {
          const candidate = match[0];
          const candUser = await ensureUser(candidate);
          if (candUser) {
            matchedUserId = candidate;
          }
        } else if (db.users[comment]) {
          matchedUserId = comment;
        }
      }

      const usdRate = await getLiveTonPrice();
      const amountUsd = Number((tonAmount * usdRate).toFixed(2));

      // If user provided no memo/comment or used a promote/task memo, check active deposit session
      if (!matchedUserId && amountUsd >= AILAB_MATH.MIN_DEPOSIT_USD) {
        matchedUserId = findMatchingIntent('GRAM', amountUsd) || findMatchingIntent('TON', amountUsd);
      }

      if (matchedUserId) {
        if (amountUsd >= AILAB_MATH.MIN_DEPOSIT_USD) {
          await creditUserDeposit({
            telegramId: matchedUserId,
            networkId: 'GRAM',
            amountUsd: amountUsd,
            txHash: txHash,
            senderAddress: inMsg.source,
            isAuto: true,
            note: `Auto TON deposit: ${tonAmount.toFixed(4)} TON${comment ? ' (Memo: ' + comment + ')' : ''}`,
          });
          creditedCount++;
        }
      } else {
        // Track in unclaimed deposits so admin can review and credit with 1 click
        if (!db.unclaimedDeposits) db.unclaimedDeposits = [];
        const isAlreadyLogged = db.unclaimedDeposits.some(u => u.txHash === txHash);
        if (!isAlreadyLogged) {
          db.unclaimedDeposits.unshift({
            txHash,
            network: 'TON',
            tonAmount,
            amountUsd,
            senderAddress: inMsg.source,
            comment,
            timestamp: Date.now(),
          });
          saveDb();
          logWatcher(`⚠️ Unclaimed incoming TON deposit detected: ${tonAmount} TON ($${amountUsd} USD) from ${inMsg.source} [Memo: ${comment || 'none'}]`);
        }
      }
    }
  } catch (err) {
    // Network errors are silenced to avoid crashing background watcher
  }

  return creditedCount;
}

// ============================================================================
// 2. BSC BLOCKCHAIN SCANNER & VERIFIER (EVM RPC)
// ============================================================================
const BSC_RPCS = [
  'https://bsc-dataseed.binance.org',
  'https://bsc-dataseed1.binance.org',
  'https://bsc-dataseed2.binance.org',
  'https://1rpc.io/bnb',
  'https://bsc.meowrpc.com',
];

const BASE_RPCS = [
  'https://mainnet.base.org',
  'https://base-rpc.publicnode.com',
  'https://1rpc.io/base',
];

const ETH_RPCS = [
  'https://ethereum-rpc.publicnode.com',
  'https://eth.llamarpc.com',
  'https://1rpc.io/eth',
];

async function callEvmRpc(rpcs, method, params) {
  for (const rpc of rpcs) {
    try {
      const res = await fetch(rpc, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params }),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.result !== undefined) {
          return json.result;
        }
      }
    } catch (e) {
      // try next rpc
    }
  }
  return null;
}

/**
 * On-chain EVM Verification for BSC, Base, and Ethereum Mainnet
 */
// Official Verified Token Contracts -> decimals (prevents fake $0 token deposit exploits)
const OFFICIAL_BSC_STABLECOINS = new Map([
  ['0x55d398326f99059ff775485246999027b3197955', 18], // BSC-USD (Official Tether USDT on BSC)
  ['0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d', 18], // Official Binance-Peg USDC on BSC
  ['0xe9e7cea3dedca5984780bafc599bd69add087d56', 18], // Official Binance-Peg BUSD on BSC
]);
const OFFICIAL_BASE_STABLECOINS = new Map([
  ['0x833589fcd6edb6e08f4c7c32d4f71b54bda02913', 6], // Official USDC on Base
  ['0xd9aaec86b65d86f6a7b5b1b0c42ffa531710b6ca', 6], // Official USDbC on Base
]);
const OFFICIAL_ETH_STABLECOINS = new Map([
  ['0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48', 6], // Official USDC on Ethereum Mainnet
  ['0xdac17f958d2ee523a2206206994597c13d831ec7', 6], // Official USDT on Ethereum Mainnet
]);
const OFFICIAL_TRON_USDT_HEX = '41a614f803b6fd780986a42c78ec9c7f77e6ded13c'; // TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t
const txVerifyLocks = new Set();

async function verifyEvmOnChainTx({ txHash, expectedRecipient, chainName, rpcs, stablecoins, getNativeUsdPrice }) {
  if (!txHash || !txHash.startsWith('0x') || txHash.length !== 66) {
    return { valid: false, reason: `Invalid ${chainName} transaction hash format` };
  }

  try {
    const receipt = await callEvmRpc(rpcs, 'eth_getTransactionReceipt', [txHash]);
    if (!receipt) {
      return { valid: false, notFound: true, reason: `Transaction not found on ${chainName} yet. Please wait for 1-2 block confirmations.` };
    }

    if (receipt.status !== '0x1') {
      return { valid: false, reason: `Transaction failed or was reverted on ${chainName}` };
    }

    const masterAddr = expectedRecipient.toLowerCase();
    let detectedUsd = 0;

    // Check ERC-20/BEP-20 Transfer logs — STRICTLY require official stablecoin contract address!
    if (Array.isArray(receipt.logs)) {
      for (const log of receipt.logs) {
        const contractAddr = (log.address || '').toLowerCase();
        const decimals = stablecoins.get(contractAddr);
        if (decimals === undefined) {
          continue; // Ignore fake/scam tokens!
        }
        if (
          log.topics &&
          log.topics[0]?.toLowerCase() === '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef' &&
          log.topics[2]
        ) {
          const toAddress = '0x' + log.topics[2].slice(26).toLowerCase();
          if (toAddress === masterAddr) {
            const rawVal = BigInt(log.data || '0x0');
            const divisor = 10n ** BigInt(Math.max(0, decimals - 2));
            detectedUsd = Number(rawVal / divisor) / 100;
            break;
          }
        }
      }
    }

    // Check native coin transfer (BNB or ETH)
    if (detectedUsd === 0) {
      const tx = await callEvmRpc(rpcs, 'eth_getTransactionByHash', [txHash]);
      if (tx && tx.to && tx.to.toLowerCase() === masterAddr) {
        const wei = BigInt(tx.value || '0x0');
        const coinAmount = Number(wei) / 1e18;
        const usdPrice = await getNativeUsdPrice();
        detectedUsd = Number((coinAmount * usdPrice).toFixed(2));
      }
    }

    if (detectedUsd <= 0) {
      return { valid: false, reason: `No official stablecoin or native transfer to our master ${chainName} address was found in this transaction.` };
    }

    return {
      valid: true,
      sender: receipt.from,
      amountUsd: detectedUsd,
    };
  } catch (err) {
    return { valid: false, reason: err.message };
  }
}

async function verifyBscOnChainTx(txHash, expectedRecipient) {
  return verifyEvmOnChainTx({
    txHash,
    expectedRecipient,
    chainName: 'BSC',
    rpcs: BSC_RPCS,
    stablecoins: OFFICIAL_BSC_STABLECOINS,
    getNativeUsdPrice: async () => 580,
  });
}

async function verifyBaseOrEthOnChainTx(txHash, expectedRecipient, preferEth = false) {
  const ethPriceFn = () => getLiveEthPrice();
  const baseCheck = () => verifyEvmOnChainTx({
    txHash,
    expectedRecipient,
    chainName: 'Base',
    rpcs: BASE_RPCS,
    stablecoins: OFFICIAL_BASE_STABLECOINS,
    getNativeUsdPrice: ethPriceFn,
  });
  const ethCheck = () => verifyEvmOnChainTx({
    txHash,
    expectedRecipient,
    chainName: 'Ethereum',
    rpcs: ETH_RPCS,
    stablecoins: OFFICIAL_ETH_STABLECOINS,
    getNativeUsdPrice: ethPriceFn,
  });

  if (preferEth) {
    const res = await ethCheck();
    if (res.valid || !res.notFound) return res;
    return await baseCheck();
  }
  const res = await baseCheck();
  if (res.valid || !res.notFound) return res;
  return await ethCheck();
}

const SOLANA_RPC = 'https://api.mainnet-beta.solana.com';
const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';

async function verifySolanaOnChainTx(txHash, expectedRecipient) {
  if (!txHash || txHash.length < 64 || txHash.length > 100 || txHash.startsWith('0x')) {
    return { valid: false, reason: 'Invalid Solana transaction signature format' };
  }
  try {
    const res = await fetch(SOLANA_RPC, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'getTransaction',
        params: [txHash, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0 }],
      }),
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) {
      return { valid: false, reason: 'Unable to contact Solana RPC. Please retry in 30 seconds.' };
    }
    const json = await res.json();
    const tx = json.result;
    if (!tx) {
      return { valid: false, reason: 'Transaction not found on Solana yet. Please wait for confirmation.' };
    }
    if (tx.meta?.err) {
      return { valid: false, reason: 'Solana transaction failed on-chain.' };
    }

    const keys = (tx.transaction?.message?.accountKeys || []).map(k =>
      typeof k === 'string' ? k : k?.pubkey
    );
    const targetIdx = keys.findIndex(k => k === expectedRecipient);
    if (targetIdx === -1) {
      return { valid: false, reason: 'This Solana transaction was not sent to our master Solana wallet.' };
    }

    const pre = Number(tx.meta?.preBalances?.[targetIdx] || 0);
    const post = Number(tx.meta?.postBalances?.[targetIdx] || 0);
    const solDiff = (post - pre) / 1e9;
    if (solDiff <= 0) {
      return { valid: false, reason: 'No positive SOL transfer to our master Solana wallet found in this transaction.' };
    }

    const solPrice = await getLiveSolPrice();
    const amountUsd = Number((solDiff * solPrice).toFixed(2));
    return {
      valid: true,
      sender: keys[0] || '',
      amountUsd,
      solAmount: solDiff,
      blockTime: tx.blockTime || 0,
    };
  } catch (err) {
    return { valid: false, reason: err.message };
  }
}

async function scanRecentEvmStablecoinTransfers({ rpcs, stablecoins, expectedRecipient, networkId, chainLabel, lookbackBlocks = 3000 }) {
  if (!expectedRecipient) return [];
  const bnHex = await callEvmRpc(rpcs, 'eth_blockNumber', []);
  if (!bnHex) return [];
  const latest = Number(BigInt(bnHex));
  const fromBlock = '0x' + Math.max(0, latest - lookbackBlocks).toString(16);
  const toTopic = '0x000000000000000000000000' + expectedRecipient.toLowerCase().replace(/^0x/, '');

  const logs = await callEvmRpc(rpcs, 'eth_getLogs', [{
    fromBlock,
    toBlock: 'latest',
    address: Array.from(stablecoins.keys()),
    topics: [TRANSFER_TOPIC, null, toTopic],
  }]);
  if (!Array.isArray(logs)) return [];

  const results = [];
  for (const log of logs) {
    const txHash = log.transactionHash;
    if (!txHash) continue;
    const alreadyCredited = (db.deposits || []).some(d => d.txHash && d.txHash.toLowerCase() === txHash.toLowerCase());
    if (alreadyCredited) continue;

    const decimals = stablecoins.get((log.address || '').toLowerCase());
    if (decimals === undefined) continue;
    const rawVal = BigInt(log.data || '0x0');
    const divisor = 10n ** BigInt(Math.max(0, decimals - 2));
    const amountUsd = Number(rawVal / divisor) / 100;
    if (amountUsd < AILAB_MATH.MIN_DEPOSIT_USD) continue;

    const sender = log.topics?.[1] ? '0x' + log.topics[1].slice(26).toLowerCase() : '';
    results.push({
      txHash,
      amountUsd,
      sender,
      networkId,
      note: `On-chain ${chainLabel} stablecoin transfer: $${amountUsd.toFixed(2)}`,
    });
  }
  return results;
}

// ============================================================================
// 3. TRON BLOCKCHAIN SCANNER & VERIFIER (TronGrid)
// ============================================================================
async function scanTronTransactions() {
  const masterWallets = getMasterWallets();
  const address = masterWallets.TRON;
  if (!address || address.length < 10) return 0;

  let creditedCount = 0;
  try {
    const res = await fetch(`https://api.trongrid.io/v1/accounts/${encodeURIComponent(address)}/transactions/trc20?limit=25`, {
      headers: { 'Accept': 'application/json' },
    });

    if (!res.ok) return 0;
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return 0;

    for (const item of json.data) {
      if (item.to !== address) continue;
      const txHash = item.transaction_id;
      if (!txHash) continue;

      const alreadyCredited = db.deposits.some(
        d => d.txHash && d.txHash.toLowerCase() === txHash.toLowerCase()
      );
      if (alreadyCredited) continue;

      // USDT TRC-20 has 6 decimals
      const rawVal = parseFloat(item.value || 0);
      const usdt = rawVal / 1e6;

      if (usdt >= AILAB_MATH.MIN_DEPOSIT_USD) {
        const matchedUserId = findMatchingIntent('USDT_TRC20', usdt);
        if (matchedUserId) {
          await creditUserDeposit({
            telegramId: matchedUserId,
            networkId: 'USDT_TRC20',
            amountUsd: usdt,
            txHash: txHash,
            senderAddress: item.from,
            isAuto: true,
            note: `Auto TRON USDT deposit: ${usdt.toFixed(2)} USDT`,
          });
          creditedCount++;
        }
      }
    }
  } catch (e) {
    // Silent
  }

  return creditedCount;
}

/**
 * On-chain Verification for TRON TRC-20
 */
async function verifyTronOnChainTx(txHash, expectedRecipient) {
  if (!txHash || txHash.length < 50) {
    return { valid: false, reason: 'Invalid Tron transaction hash' };
  }

  try {
    const res = await fetch('https://api.trongrid.io/wallet/gettransactionbyid', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value: txHash.trim() }),
    });

    if (!res.ok) {
      return { valid: false, reason: 'Unable to connect to TronGrid' };
    }

    const tx = await res.json();
    if (!tx || !tx.ret || tx.ret.length === 0) {
      return { valid: false, reason: 'Transaction not found on Tron network yet. Please wait 30 seconds for block confirmations.' };
    }

    const contractRet = tx.ret[0].contractRet;
    if (contractRet !== 'SUCCESS') {
      return { valid: false, reason: `Tron transaction status: ${contractRet}` };
    }

    const contract = tx.raw_data?.contract?.[0];
    if (!contract || !contract.parameter || !contract.parameter.value) {
      return { valid: false, reason: 'No contract details found in Tron transaction.' };
    }

    const val = contract.parameter.value;
    const masterTronHex = '41f2914d2444d069f66dad3513ab4b7b1a09d25e9c'; // TY5nbCJXr6odDsXa1gE5uJv2ikDHvtPU2z
    let detectedUsd = 0;
    let sender = val.owner_address || '';

    if (contract.type === 'TriggerSmartContract') {
      const tokenContractHex = (val.contract_address || '').toLowerCase();
      if (tokenContractHex !== OFFICIAL_TRON_USDT_HEX) {
        return { valid: false, reason: 'Only official TRON USDT (TRC20) transfers are accepted.' };
      }
      const data = val.data || '';
      if (data.startsWith('a9059cbb')) {
        const toHex = data.slice(8, 72).toLowerCase();
        if (toHex.includes('f2914d2444d069f66dad3513ab4b7b1a09d25e9c')) {
          const rawAmountHex = data.slice(72);
          const rawAmount = parseInt(rawAmountHex, 16);
          detectedUsd = Number((rawAmount / 1e6).toFixed(2));
        }
      }
    } else if (contract.type === 'TransferContract') {
      const toAddr = (val.to_address || '').toLowerCase();
      if (toAddr === masterTronHex) {
        const trxVal = (Number(val.amount) || 0) / 1e6;
        detectedUsd = Number((trxVal * 0.20).toFixed(2));
      }
    }

    if (detectedUsd <= 0) {
      return { valid: false, reason: 'Transaction recipient does not match our official Tron master wallet or amount is 0.' };
    }

    return {
      valid: true,
      amountUsd: detectedUsd,
      sender,
      txHash,
    };
  } catch (err) {
    return { valid: false, reason: err.message };
  }
}

// ============================================================================
// 4. ON-DEMAND INSTANT VERIFICATION ROUTE
// ============================================================================
/**
 * Verifies and credits deposit with on-chain lookup.
 * Called when user enters a txHash or requests instant verification.
 */
export async function autoVerifyTxHash({ telegramId, networkId, txHash, amountUsd }) {
  const cleanTx = (txHash || '').trim();
  const uid = String(telegramId || '').trim();

  if (!cleanTx) {
    throw new Error('Please enter your transaction hash (TXID) from your wallet');
  }
  if (db.bannedUsers && db.bannedUsers[uid]) {
    throw new Error('Account suspended for security violations.');
  }
  const lockKey = cleanTx.toLowerCase();
  if (txVerifyLocks.has(lockKey)) {
    throw new Error('Verification already in progress for this transaction.');
  }
  txVerifyLocks.add(lockKey);
  try {

  // Anti-fraud: reject simulated hashes
  if (cleanTx.startsWith('0xsim_') || cleanTx.startsWith('sim_')) {
    throw new Error('Simulated transaction hashes are strictly prohibited.');
  }

  // Anti-fraud: reject wallet addresses submitted in place of transaction hashes
  if (cleanTx.startsWith('T') && cleanTx.length >= 33 && cleanTx.length <= 36) {
    throw new Error('You entered a Tron wallet address. Please enter the Transaction Hash (TXID) from your wallet transfer history.');
  }
  if (cleanTx.startsWith('0x') && cleanTx.length === 42) {
    throw new Error('You entered an EVM wallet address. Please enter the 66-character Transaction Hash (TXID) from your wallet transfer.');
  }
  if (cleanTx.startsWith('UQ') || cleanTx.startsWith('EQ')) {
    throw new Error('You entered a TON wallet address. Please enter your Transaction Hash from your wallet history.');
  }

  // Double-spend guard: Memory
  const existing = (db.deposits || []).find(
    d => d.txHash && d.txHash.toLowerCase() === cleanTx.toLowerCase()
  );
  if (existing) {
    throw new Error('This transaction hash has already been credited.');
  }

  // Double-spend guard: Supabase cloud
  if (isSupabaseConfigured()) {
    try {
      const { data: remoteDep } = await supabase
        .from('deposits')
        .select('id, tx_hash')
        .eq('tx_hash', cleanTx)
        .maybeSingle();
      if (remoteDep) {
        throw new Error('This transaction hash has already been credited in the blockchain database.');
      }
    } catch (e) {
      if (e.message && e.message.includes('already been credited')) throw e;
    }
  }

  const masterWallets = getMasterWallets();
  let verifiedAmount = 0; // STRICT: Start at 0, NEVER trust user-supplied amount!
  let senderAddr = '';

  // Network-specific on-chain lookup
  if (networkId === 'USDT_BEP20' || networkId === 'BNB') {
    const check = await verifyBscOnChainTx(cleanTx, masterWallets.BSC);
    if (!check.valid || !check.amountUsd || check.amountUsd <= 0) {
      throw new Error(check.reason || 'Transaction could not be verified on the BSC blockchain.');
    }
    verifiedAmount = check.amountUsd;
    if (check.sender) senderAddr = check.sender;
  } else if (networkId === 'USDT_TRC20' || networkId === 'TRX') {
    const check = await verifyTronOnChainTx(cleanTx, masterWallets.TRON);
    if (!check.valid || !check.amountUsd || check.amountUsd <= 0) {
      throw new Error(check.reason || 'Transaction could not be verified on the Tron blockchain.');
    }
    verifiedAmount = check.amountUsd;
    if (check.sender) senderAddr = check.sender;
  } else if (networkId === 'GRAM' || networkId === 'TON') {
    const masterTon = masterWallets.TON;
    const txRes = await fetch(`https://toncenter.com/api/v2/getTransactions?address=${encodeURIComponent(masterTon)}&limit=40`);
    const txData = await txRes.json();
    if (!txData.ok || !Array.isArray(txData.result)) {
      throw new Error('Unable to contact TON network explorer. Please retry in 30 seconds.');
    }
    const matchedTx = txData.result.find(t => t.transaction_id?.hash === cleanTx || t.in_msg?.hash === cleanTx);
    if (!matchedTx) {
      throw new Error('Transaction hash not found on TON blockchain for master wallet. Please check your TXID.');
    }
    // Reject old historical transactions (> 4 hours old) to prevent stealing unclaimed old TXs
    const txAgeSeconds = Math.floor(Date.now() / 1000) - Number(matchedTx.utime || 0);
    if (matchedTx.utime && txAgeSeconds > 4 * 3600) {
      throw new Error('This TON transaction is older than 4 hours. Please contact support with your wallet screenshot.');
    }
    // Reject if the TON memo belongs to a different Telegram user ID
    const rawMemo = String(matchedTx.in_msg?.message || '').trim();
    const memoIdMatch = rawMemo.match(/\b(\d{6,12})\b/);
    if (memoIdMatch && memoIdMatch[1] !== uid) {
      throw new Error('This TON transaction memo belongs to a different user.');
    }
    const tonVal = (parseFloat(matchedTx.in_msg?.value || 0)) / 1e9;
    const rate = await getLiveTonPrice();
    const detectedUsd = Number((tonVal * rate).toFixed(2));
    if (detectedUsd < 0.2) {
      throw new Error(`Transaction amount ($${detectedUsd} USD) is below minimum deposit requirement.`);
    }
    verifiedAmount = detectedUsd;
    if (matchedTx.in_msg?.source) senderAddr = matchedTx.in_msg.source;
  } else if (networkId === 'BASE' || networkId === 'ETH' || networkId === 'ETH_ERC20' || networkId === 'USDT_ERC20' || networkId === 'USDC_ERC20') {
    const preferEth = networkId !== 'BASE';
    const check = await verifyBaseOrEthOnChainTx(cleanTx, masterWallets.BASE || masterWallets.BSC, preferEth);
    if (!check.valid || !check.amountUsd || check.amountUsd <= 0) {
      throw new Error(check.reason || 'Transaction could not be verified on Base or Ethereum Mainnet.');
    }
    verifiedAmount = check.amountUsd;
    if (check.sender) senderAddr = check.sender;
  } else if (networkId === 'SOL' || networkId === 'SOLANA') {
    const check = await verifySolanaOnChainTx(cleanTx, masterWallets.SOLANA);
    if (!check.valid || !check.amountUsd || check.amountUsd <= 0) {
      throw new Error(check.reason || 'Transaction could not be verified on Solana.');
    }
    verifiedAmount = check.amountUsd;
    if (check.sender) senderAddr = check.sender;
  } else {
    // REJECT ANY OTHER NETWORK
    throw new Error(`Automatic on-chain verification is only supported for TON (GRAM), BSC (BEP20 USDT/BNB), TRON, Base, Ethereum Mainnet, and Solana. Network '${networkId}' is not supported.`);
  }

  // Strict guard: verifiedAmount must meet minimum deposit requirement
  const minDep = Number(AILAB_MATH.MIN_DEPOSIT_USD) || 1.0;
  if (!verifiedAmount || verifiedAmount < minDep) {
    throw new Error(`On-chain verification failed: Detected $${Number(verifiedAmount || 0).toFixed(2)} USD, which is below the $${minDep.toFixed(2)} minimum deposit.`);
  }

  return await creditUserDeposit({
    telegramId,
    networkId,
    amountUsd: verifiedAmount,
    txHash: cleanTx,
    senderAddress: senderAddr,
    isAuto: false,
    note: 'Instant On-Chain Verified',
  });
  } finally {
    txVerifyLocks.delete(lockKey);
  }
}

export async function verifyDepositOnDemand({ telegramId, networkId, amountUsd, txHash }) {
  const amount = parseFloat(amountUsd || 1.0);

  // If a transaction hash was entered, verify that specific hash on-chain
  if (txHash && txHash.trim()) {
    return await autoVerifyTxHash({ telegramId, networkId, txHash: txHash.trim(), amountUsd: amount });
  }

  // If no hash was provided, query the blockchain explorer right now for a real uncredited incoming transfer
  const masterWallets = getMasterWallets();
  let detected = null;

  // 1. TON check (Toncenter)
  if (['GRAM', 'TON'].includes(networkId)) {
    const address = masterWallets.TON;
    if (address) {
      try {
        const res = await fetch(`https://toncenter.com/api/v2/getTransactions?address=${encodeURIComponent(address)}&limit=15`, {
          headers: { 'Accept': 'application/json' },
        });
        if (res.ok) {
          const json = await res.json();
          if (json.ok && Array.isArray(json.result)) {
            for (const tx of json.result) {
              const inMsg = tx.in_msg;
              if (!inMsg) continue;
              const hash = tx.transaction_id?.hash;
              if (!hash) continue;

              let comment = '';
              if (inMsg.message) comment = inMsg.message.trim();
              else if (inMsg.decoded_body?.text) comment = inMsg.decoded_body.text.trim();

              const alreadyCredited = db.deposits.some(d => d.txHash && d.txHash.toLowerCase() === hash.toLowerCase());
              if (alreadyCredited) continue;

              const nanoTons = parseFloat(inMsg.value || 0);
              const tonVal = nanoTons / 1e9;
              const usdRate = await getLiveTonPrice();
              const usdVal = Number((tonVal * usdRate).toFixed(2));
              if (usdVal >= AILAB_MATH.MIN_DEPOSIT_USD) {
                detected = {
                  txHash: hash,
                  amountUsd: usdVal,
                  sender: inMsg.source,
                  networkId: 'GRAM',
                  note: `On-chain TON transfer: ${tonVal.toFixed(4)} TON`,
                };
                break;
              }
            }
          }
        }
      } catch (e) {}
    }
  }

  // 2. TRON check (TronGrid)
  if (['USDT_TRC20', 'TRX'].includes(networkId) && !detected) {
    const address = masterWallets.TRON;
    if (address) {
      try {
        const res = await fetch(`https://api.trongrid.io/v1/accounts/${encodeURIComponent(address)}/transactions/trc20?limit=15`, {
          headers: { 'Accept': 'application/json' },
        });
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data)) {
            for (const item of json.data) {
              if (item.to !== address) continue;
              const hash = item.transaction_id;
              if (!hash) continue;

              const alreadyCredited = db.deposits.some(d => d.txHash && d.txHash.toLowerCase() === hash.toLowerCase());
              if (alreadyCredited) continue;

              const usdt = parseFloat(item.value || 0) / 1e6;
              if (usdt >= AILAB_MATH.MIN_DEPOSIT_USD) {
                detected = {
                  txHash: hash,
                  amountUsd: Number(usdt.toFixed(2)),
                  sender: item.from,
                  networkId: 'USDT_TRC20',
                  note: `On-chain TRON USDT: ${usdt.toFixed(2)} USDT`,
                };
                break;
              }
            }
          }
        }
      } catch (e) {}
    }
  }

  // 3. BSC check (USDT/USDC/BUSD BEP20)
  if (['USDT_BEP20', 'BNB'].includes(networkId) && !detected) {
    try {
      const found = await scanRecentEvmStablecoinTransfers({
        rpcs: BSC_RPCS,
        stablecoins: OFFICIAL_BSC_STABLECOINS,
        expectedRecipient: masterWallets.BSC,
        networkId: 'USDT_BEP20',
        chainLabel: 'BSC BEP20',
        lookbackBlocks: 3000,
      });
      if (found.length > 0) detected = found[0];
    } catch (e) {}
  }

  // 4. Base & Ethereum Mainnet check (USDC/USDT)
  if (['BASE', 'ETH', 'ETH_ERC20', 'USDT_ERC20', 'USDC_ERC20'].includes(networkId) && !detected) {
    const evmAddr = masterWallets.BASE || masterWallets.BSC;
    try {
      const baseFound = await scanRecentEvmStablecoinTransfers({
        rpcs: BASE_RPCS,
        stablecoins: OFFICIAL_BASE_STABLECOINS,
        expectedRecipient: evmAddr,
        networkId: 'BASE',
        chainLabel: 'Base',
        lookbackBlocks: 4000,
      });
      if (baseFound.length > 0) detected = baseFound[0];
    } catch (e) {}
    if (!detected) {
      try {
        const ethFound = await scanRecentEvmStablecoinTransfers({
          rpcs: ETH_RPCS,
          stablecoins: OFFICIAL_ETH_STABLECOINS,
          expectedRecipient: evmAddr,
          networkId: 'ETH',
          chainLabel: 'Ethereum',
          lookbackBlocks: 1000,
        });
        if (ethFound.length > 0) detected = ethFound[0];
      } catch (e) {}
    }
  }

  // 5. Solana check (SOL)
  if (['SOL', 'SOLANA'].includes(networkId) && !detected && masterWallets.SOLANA) {
    try {
      const sigRes = await fetch(SOLANA_RPC, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'getSignaturesForAddress',
          params: [masterWallets.SOLANA, { limit: 10 }],
        }),
        signal: AbortSignal.timeout(6000),
      });
      if (sigRes.ok) {
        const sigJson = await sigRes.json();
        const nowSec = Math.floor(Date.now() / 1000);
        for (const s of (sigJson.result || [])) {
          if (s.err) continue;
          if (s.blockTime && (nowSec - Number(s.blockTime)) > 4 * 3600) continue;
          const alreadyCredited = db.deposits.some(d => d.txHash && d.txHash.toLowerCase() === s.signature.toLowerCase());
          if (alreadyCredited) continue;
          const check = await verifySolanaOnChainTx(s.signature, masterWallets.SOLANA);
          if (check.valid && check.amountUsd >= AILAB_MATH.MIN_DEPOSIT_USD) {
            detected = {
              txHash: s.signature,
              amountUsd: check.amountUsd,
              sender: check.sender,
              networkId: 'SOL',
              note: `On-chain SOL transfer: ${check.solAmount.toFixed(4)} SOL`,
            };
            break;
          }
        }
      }
    } catch (e) {}
  }

  // IF NO REAL ON-CHAIN TRANSACTION EXISTS: REJECT! NEVER CREDIT FREE MONEY!
  if (!detected) {
    throw new Error(
      `No uncredited transfer detected on ${networkId} blockchain yet. Please transfer the funds from your wallet first, then wait 30-60 seconds for network confirmations.`
    );
  }

  // Credit the verified on-chain deposit
  return await creditUserDeposit({
    telegramId,
    networkId: detected.networkId || networkId,
    amountUsd: detected.amountUsd,
    txHash: detected.txHash,
    senderAddress: detected.sender || '',
    isAuto: true,
    note: detected.note || 'On-chain verified deposit',
  });
}

async function scanEvmAndSolanaTransactions() {
  const masterWallets = getMasterWallets();
  let creditedCount = 0;

  const evmChains = [
    { rpcs: BSC_RPCS, stablecoins: OFFICIAL_BSC_STABLECOINS, addr: masterWallets.BSC, networkId: 'USDT_BEP20', label: 'BSC BEP20', lookback: 1500 },
    { rpcs: BASE_RPCS, stablecoins: OFFICIAL_BASE_STABLECOINS, addr: masterWallets.BASE || masterWallets.BSC, networkId: 'BASE', label: 'Base', lookback: 2500 },
    { rpcs: ETH_RPCS, stablecoins: OFFICIAL_ETH_STABLECOINS, addr: masterWallets.BASE || masterWallets.BSC, networkId: 'ETH', label: 'Ethereum', lookback: 600 },
  ];

  for (const chain of evmChains) {
    try {
      const transfers = await scanRecentEvmStablecoinTransfers({
        rpcs: chain.rpcs,
        stablecoins: chain.stablecoins,
        expectedRecipient: chain.addr,
        networkId: chain.networkId,
        chainLabel: chain.label,
        lookbackBlocks: chain.lookback,
      });
      for (const tr of transfers) {
        let matchedUserId = tr.sender ? (db.walletToUser?.[tr.sender] || db.walletToUser?.[tr.sender.toLowerCase()]) : null;
        if (!matchedUserId) {
          matchedUserId = findMatchingIntent(chain.networkId, tr.amountUsd);
        }
        if (matchedUserId) {
          await creditUserDeposit({
            telegramId: matchedUserId,
            networkId: chain.networkId,
            amountUsd: tr.amountUsd,
            txHash: tr.txHash,
            senderAddress: tr.sender,
            isAuto: true,
            note: `Auto ${tr.note}`,
          });
          creditedCount++;
        }
      }
    } catch (e) {}
  }

  if (masterWallets.SOLANA) {
    try {
      const sigRes = await fetch(SOLANA_RPC, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'getSignaturesForAddress',
          params: [masterWallets.SOLANA, { limit: 8 }],
        }),
        signal: AbortSignal.timeout(6000),
      });
      if (sigRes.ok) {
        const sigJson = await sigRes.json();
        const nowSec = Math.floor(Date.now() / 1000);
        for (const s of (sigJson.result || [])) {
          if (s.err) continue;
          if (s.blockTime && (nowSec - Number(s.blockTime)) > 4 * 3600) continue;
          const alreadyCredited = (db.deposits || []).some(d => d.txHash && d.txHash.toLowerCase() === s.signature.toLowerCase());
          if (alreadyCredited) continue;
          const check = await verifySolanaOnChainTx(s.signature, masterWallets.SOLANA);
          if (!check.valid || check.amountUsd < AILAB_MATH.MIN_DEPOSIT_USD) continue;
          let matchedUserId = check.sender ? (db.walletToUser?.[check.sender] || db.walletToUser?.[check.sender.toLowerCase()]) : null;
          if (!matchedUserId) matchedUserId = findMatchingIntent('SOL', check.amountUsd);
          if (matchedUserId) {
            await creditUserDeposit({
              telegramId: matchedUserId,
              networkId: 'SOL',
              amountUsd: check.amountUsd,
              txHash: s.signature,
              senderAddress: check.sender,
              isAuto: true,
              note: `Auto SOL deposit: ${check.solAmount.toFixed(4)} SOL`,
            });
            creditedCount++;
          }
        }
      }
    } catch (e) {}
  }

  return creditedCount;
}

// ============================================================================
// 5. MASTER SCANNER CYCLE
// ============================================================================
export async function scanAllChains() {
  watcherState.lastScanTimestamp = Date.now();
  watcherState.totalScansCompleted += 1;

  let totalDetected = 0;
  try {
    const tonCredited = await scanTonTransactions();
    totalDetected += tonCredited;
  } catch (e) {
    // Continue
  }

  try {
    const tronCredited = await scanTronTransactions();
    totalDetected += tronCredited;
  } catch (e) {
    // Continue
  }

  try {
    const evmSolCredited = await scanEvmAndSolanaTransactions();
    totalDetected += evmSolCredited;
  } catch (e) {
    // Continue
  }

  if (totalDetected > 0) {
    logWatcher(`Scan #${watcherState.totalScansCompleted} auto-detected and credited ${totalDetected} deposits!`);
  }

  return {
    scansCompleted: watcherState.totalScansCompleted,
    detectedInScan: totalDetected,
    timestamp: watcherState.lastScanTimestamp,
  };
}

let pollTimer = null;
export function startDepositWatcher() {
  if (watcherState.isRunning) return;
  watcherState.isRunning = true;

  initWalletMapping();
  logWatcher(`🚀 Starting Multi-Chain Deposit Watcher (TON, BSC, TRON) polling every ${watcherState.pollIntervalMs / 1000}s`);

  // Run initial scan after 5 seconds
  setTimeout(() => {
    scanAllChains();
  }, 5000);

  // Background recurring polling: 30s when a user recently opened Deposit, 2m when idle (saves ~75% Render bandwidth)
  pollTimer = setInterval(() => {
    const now = Date.now();
    const isActiveWindow = lastDepositActivityAt > 0 && (now - lastDepositActivityAt) < 5 * 60 * 1000;
    const lastScanMs = watcherState.lastScanTimestamp ? new Date(watcherState.lastScanTimestamp).getTime() : 0;
    const minInterval = isActiveWindow ? 30000 : watcherState.pollIntervalMs;
    if (!lastScanMs || (now - lastScanMs) >= minInterval - 1000) {
      scanAllChains();
    }
  }, 30000);
}

export function stopDepositWatcher() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
  watcherState.isRunning = false;
  logWatcher('Deposit Watcher stopped.');
}

export function getDepositWatcherStatus() {
  const masterWallets = getMasterWallets();
  return {
    ...watcherState,
    masterWallets,
  };
}
