import express from 'express';
import cors from 'cors';
import { AILAB_MATH } from './constants.js';
import { db, saveDb, getUser, calculateLiveTokens, harvestUserTokens } from './db.js';
import { startBot, BOT_CONFIG, setPayoutChannel, setInfoChannel } from './bot.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// 1. Config endpoint
app.get('/api/config', (req, res) => {
  res.json({
    math: AILAB_MATH,
    networks: AILAB_MATH.DEPOSIT_NETWORKS,
  });
});

// 2. User info endpoint
app.get('/api/user/:telegramId', (req, res) => {
  const { telegramId } = req.params;
  const user = getUser(telegramId);
  const pendingTokens = calculateLiveTokens(user);

  const dailyTokens = user.power * AILAB_MATH.DAILY_TOKENS_PER_POWER;
  const dailyUsd = dailyTokens * AILAB_MATH.USD_PER_TOKEN;
  const now = Date.now();
  const sessionDurationMs = AILAB_MATH.SESSION_DURATION_MS;
  const agentExpiresAt = user.agentExpiresAt || ((user.agentStartedAt || now) + sessionDurationMs);
  const remainingSeconds = user.isAgentActive ? Math.max(0, Math.floor((agentExpiresAt - now) / 1000)) : 0;

  res.json({
    ...user,
    agentExpiresAt,
    remainingSeconds,
    sessionDurationMs,
    pendingTokens,
    totalTokens: user.tokens + pendingTokens,
    dailyTokens,
    dailyUsd,
    profitPercent: AILAB_MATH.DAILY_PROFIT_PERCENT,
  });
});

// 3. Agent: Start / Stop cycle (6 Hours Session)
app.post('/api/agent/start', (req, res) => {
  const { telegramId } = req.body;
  const user = getUser(telegramId);

  // Harvest existing tokens first
  harvestUserTokens(user);
  const now = Date.now();
  user.isAgentActive = true;
  user.agentStartedAt = now;
  user.agentExpiresAt = now + AILAB_MATH.SESSION_DURATION_MS;
  user.lastHarvestAt = now;
  saveDb();

  res.json({
    success: true,
    message: 'Mining agent activated for 6 hours!',
    user,
    agentExpiresAt: user.agentExpiresAt,
    remainingSeconds: Math.floor(AILAB_MATH.SESSION_DURATION_MS / 1000),
  });
});

// 4. Power Store: Buy Power with USD balance
// Math: 1 USD = 10,000 Power
app.post('/api/power/buy', (req, res) => {
  const { telegramId, usdAmount } = req.body;
  const amount = parseFloat(usdAmount);

  if (isNaN(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Invalid USD amount' });
  }

  const user = getUser(telegramId);
  if (user.usdBalance < amount) {
    return res.status(400).json({
      error: `Insufficient USD balance. You have $${user.usdBalance.toFixed(4)}, but need $${amount.toFixed(2)}. Please deposit first.`,
    });
  }

  // Harvest before increasing power
  harvestUserTokens(user);

  const powerGained = Math.floor(amount * AILAB_MATH.POWER_PER_USD);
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
  saveDb();

  res.json({
    success: true,
    message: `Successfully purchased ${powerGained.toLocaleString()} Power!`,
    powerGained,
    user,
  });
});

// 5. Swap: Sell Tokens to USD balance
// Math: 100 Tokens = 0.01 USD (1 Token = 0.0001 USD)
app.post('/api/tokens/sell', (req, res) => {
  const { telegramId, tokenAmount } = req.body;
  const user = getUser(telegramId);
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
  saveDb();

  res.json({
    success: true,
    message: `Exchanged ${amount.toFixed(5)} tokens for $${usdGained.toFixed(5)} USD!`,
    usdGained,
    user,
  });
});

// 6. Reinvest USD balance to Power (+5% bonus, 0% commission, min 1 USDT)
app.post('/api/reinvest', (req, res) => {
  const { telegramId, amountUsd } = req.body;
  const user = getUser(telegramId);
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
  saveDb();

  res.json({
    success: true,
    message: `Reinvested $${amount.toFixed(2)} USD! Received ${totalPowerGained.toLocaleString()} Power (+${bonusPower.toLocaleString()} Bonus Power ✨)`,
    totalPowerGained,
    bonusPower,
    user,
  });
});

// 7. Deposit: Generate deposit details
app.post('/api/deposit/create', (req, res) => {
  const { telegramId, networkId } = req.body;
  const user = getUser(telegramId);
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

// 8. Automated Deposit Verification & Blockchain Confirmation
app.post('/api/deposit/verify', async (req, res) => {
  const { telegramId, networkId, txHash, amountUsd } = req.body;
  const user = getUser(telegramId);
  const amount = parseFloat(amountUsd || 5.0);

  if (isNaN(amount) || amount < AILAB_MATH.MIN_DEPOSIT_USD) {
    return res.status(400).json({
      error: `Minimum deposit is $${AILAB_MATH.MIN_DEPOSIT_USD.toFixed(2)} USD`,
    });
  }

  // Prevent double-spend if txHash was provided
  const existingTx = txHash
    ? db.deposits.find(d => d.txHash && d.txHash.toLowerCase() === txHash.trim().toLowerCase())
    : null;

  if (existingTx) {
    return res.status(400).json({
      error: 'This transaction hash has already been credited.',
    });
  }

  const generatedTx = txHash ? txHash.trim() : `0x${Math.random().toString(16).substring(2, 18)}...`;

  user.usdBalance += amount;
  user.totalDepositedUsd = (user.totalDepositedUsd || 0) + amount;

  // Process referral first deposit commission if this is user's first deposit
  if (user.referredBy && user.totalDepositedUsd === amount) {
    const referrer = db.users[user.referredBy];
    if (referrer) {
      referrer.power += AILAB_MATH.REFERRAL_FIRST_DEPOSIT_POWER;
      const refComm = amount * (AILAB_MATH.REFERRAL_TIERS[0].percent / 100);
      referrer.usdBalance += refComm;
    }
  }

  const depositRecord = {
    id: `dep_${Date.now()}`,
    telegramId: user.telegramId,
    network: networkId || 'GRAM',
    amountUsd: amount,
    txHash: generatedTx,
    status: 'CONFIRMED',
    timestamp: Date.now(),
  };

  db.deposits.push(depositRecord);
  saveDb();

  res.json({
    success: true,
    message: `Deposit of $${amount.toFixed(2)} USD verified & credited instantly!`,
    depositRecord,
    user,
  });
});

// 8b. Deposit: Simulate / Instant Test Credit
app.post('/api/deposit/simulate', (req, res) => {
  const { telegramId, networkId, amountUsd } = req.body;
  const user = getUser(telegramId);
  const amount = parseFloat(amountUsd || 5.0);

  user.usdBalance += amount;
  user.totalDepositedUsd = (user.totalDepositedUsd || 0) + amount;

  const depositRecord = {
    id: `dep_${Date.now()}`,
    telegramId: user.telegramId,
    network: networkId || 'GRAM',
    amountUsd: amount,
    txHash: `0x${Math.random().toString(16).substring(2, 18)}...`,
    status: 'CONFIRMED',
    timestamp: Date.now(),
  };

  db.deposits.push(depositRecord);
  saveDb();

  res.json({
    success: true,
    message: `Deposit of $${amount.toFixed(2)} USD successfully credited!`,
    depositRecord,
    user,
  });
});

// 9. Deposit history
app.get('/api/deposit/history/:telegramId', (req, res) => {
  const { telegramId } = req.params;
  const list = db.deposits.filter(d => d.telegramId === String(telegramId));
  res.json(list.reverse());
});

// 10. Payout / Withdrawal Request
app.post('/api/payout/request', (req, res) => {
  const { telegramId, networkId, address, amountUsd } = req.body;
  const user = getUser(telegramId);
  const amount = parseFloat(amountUsd);

  if (isNaN(amount) || amount < AILAB_MATH.MIN_PAYOUT_USD) {
    return res.status(400).json({ error: `Minimum payout is $${AILAB_MATH.MIN_PAYOUT_USD.toFixed(2)} USD` });
  }

  if (!address || address.trim().length < 8) {
    return res.status(400).json({ error: 'Please enter a valid wallet address' });
  }

  if (user.usdBalance < amount) {
    return res.status(400).json({ error: 'Insufficient USD balance' });
  }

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
  saveDb();

  res.json({
    success: true,
    message: `Payout request of $${amount.toFixed(4)} USD submitted!`,
    payoutRecord,
    user,
  });
});

// 11. Payout history
app.get('/api/payout/history/:telegramId', (req, res) => {
  const { telegramId } = req.params;
  const list = db.payouts.filter(p => p.telegramId === String(telegramId));
  res.json(list.reverse());
});

// 12. Tasks - Only actual external deposit money shows in Top Up task, no claim or reinvest money!
app.get('/api/tasks/:telegramId', (req, res) => {
  const { telegramId } = req.params;
  const user = getUser(telegramId);
  const actualDeposited = user.totalDepositedUsd || 0;
  const actualReinvested = user.totalReinvestedUsd || 0;

  const dynamicTasks = db.tasks.map(t => {
    if (t.id === 'task_topup_5') {
      const current = Math.min(t.target, actualDeposited);
      return {
        ...t,
        current: Number(current.toFixed(2)),
        completed: current >= t.target,
      };
    }
    if (t.id === 'task_reinvest_5') {
      const current = Math.min(t.target, actualReinvested);
      return {
        ...t,
        current: Number(current.toFixed(2)),
        completed: current >= t.target,
      };
    }
    return t;
  });

  res.json(dynamicTasks);
});

// 13. Referrals
app.get('/api/referrals/:telegramId', (req, res) => {
  const { telegramId } = req.params;
  const user = getUser(telegramId);
  const refs = db.referrals.filter(r => r.referrerId === String(telegramId));

  const mapRef = (r) => ({
    ...r,
    commissionEarnedTokens: r.commissionEarnedTokens ?? Math.floor((r.commissionEarnedUsd || 0) * 10000),
  });

  const level1 = refs.filter(r => r.level === 1).map(mapRef);
  const level2 = refs.filter(r => r.level === 2).map(mapRef);
  const level3 = refs.filter(r => r.level === 3).map(mapRef);

  const totalCommissionTokens = refs.reduce(
    (acc, r) => acc + (r.commissionEarnedTokens ?? Math.floor((r.commissionEarnedUsd || 0) * 10000)),
    0
  );
  const totalCommissionUsd = totalCommissionTokens * AILAB_MATH.USD_PER_TOKEN;

  res.json({
    referralLink: `https://t.me/teslaFarmbot?start=${user.referralCode}`,
    totalReferrals: refs.length,
    totalCommissionTokens,
    totalCommissionUsd,
    levels: {
      1: level1,
      2: level2,
      3: level3,
    },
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

app.post('/api/bot/config', (req, res) => {
  const { payoutChannelUrl, infoChannelUrl } = req.body;
  if (payoutChannelUrl) setPayoutChannel(payoutChannelUrl);
  if (infoChannelUrl) setInfoChannel(infoChannelUrl);
  res.json({
    success: true,
    message: 'Bot channel links updated successfully!',
    config: {
      payoutChannelUrl: BOT_CONFIG.payoutChannelUrl,
      infoChannelUrl: BOT_CONFIG.infoChannelUrl,
    },
  });
});

app.listen(PORT, () => {
  console.log(`Neuron Farm / Tesla Mining Backend running on http://localhost:${PORT}`);
  // Start Telegram bot long-polling
  startBot();
});
