/**
 * Direct Script to Credit a User's Deposit in NeuronFarm (Tesla Mining)
 * Usage: node scripts/credit_deposit.cjs <telegramId_or_username> [amountUsd] [txHash]
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://hqtayzamfyypcnstjlxb.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || 'sb_secret_8cm6eucZitgmhpwW1DVmvQ_3KOWmeEZ';

const targetUser = process.argv[2];
const amountUsd = parseFloat(process.argv[3] || '0.84'); // 0.7 TON * 1.20 = $0.84 USD
const txHash = process.argv[4] || '5GaMR6xMHACX37oW+QcZ1ZkM1JHm52Ad4o8HPekAw14=';

if (!targetUser) {
  console.error('Error: Please provide target telegramId or username!');
  console.log('Usage: node scripts/credit_deposit.cjs <telegramId_or_username> [amountUsd] [txHash]');
  process.exit(1);
}

async function run() {
  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

  console.log(`Searching for user: "${targetUser}" in Supabase...`);
  
  // Search by telegram_id or username
  let query = supabase.from('users').select('*');
  if (/^\d+$/.test(targetUser)) {
    query = query.eq('telegram_id', targetUser);
  } else {
    const cleanUname = targetUser.replace('@', '');
    query = query.ilike('username', `%${cleanUname}%`);
  }

  const { data: users, error } = await query;
  if (error) {
    console.error('Supabase query error:', error);
    process.exit(1);
  }

  if (!users || users.length === 0) {
    console.error(`User "${targetUser}" not found in Supabase!`);
    process.exit(1);
  }

  const user = users[0];
  console.log(`Found User:`, {
    telegram_id: user.telegram_id,
    username: user.username,
    name: user.full_name,
    current_power: user.power,
    current_usd: user.usd_balance,
  });

  const powerGained = Math.floor(amountUsd * 10000);
  const newPower = (user.power || 100) + powerGained;
  const newUsd = Number(((user.usd_balance || 0) + amountUsd).toFixed(4));
  const newTotalDep = Number(((user.total_deposited_usd || 0) + amountUsd).toFixed(4));

  console.log(`Updating User ${user.telegram_id}:`);
  console.log(`+ Power: +${powerGained.toLocaleString()} GH/s (${user.power} -> ${newPower})`);
  console.log(`+ USD: +$${amountUsd} ($${user.usd_balance || 0} -> $${newUsd})`);

  // 1. Update User in Supabase
  const { error: updateErr } = await supabase.from('users').update({
    power: newPower,
    usd_balance: newUsd,
    total_deposited_usd: newTotalDep,
    updated_at: new Date().toISOString(),
  }).eq('telegram_id', user.telegram_id);

  if (updateErr) {
    console.error('Failed to update user in Supabase:', updateErr);
  } else {
    console.log('✅ Supabase user successfully updated!');
  }

  // 2. Insert Deposit Record into Supabase
  const depId = `dep_${Date.now()}_auto`;
  const { error: depErr } = await supabase.from('deposits').insert({
    id: depId,
    telegram_id: user.telegram_id,
    network: 'TON (GRAM)',
    amount_usd: amountUsd,
    tx_hash: txHash,
    status: 'CONFIRMED',
    created_at: Date.now(),
  });

  if (depErr) {
    console.error('Failed to insert deposit in Supabase:', depErr);
  } else {
    console.log('✅ Deposit record inserted in Supabase:', depId);
  }

  // 3. Update local database.json if exists
  try {
    const dbPath = path.join(__dirname, '..', 'server', 'data', 'database.json');
    if (fs.existsSync(dbPath)) {
      const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
      if (db.users && db.users[user.telegram_id]) {
        db.users[user.telegram_id].power = newPower;
        db.users[user.telegram_id].usdBalance = newUsd;
        db.users[user.telegram_id].totalDepositedUsd = newTotalDep;
      }
      if (!db.deposits) db.deposits = [];
      db.deposits.push({
        id: depId,
        telegramId: String(user.telegram_id),
        network: 'TON',
        amountUsd: amountUsd,
        powerGained: powerGained,
        txHash: txHash,
        senderAddress: 'EQBZHy7BeXMlmgDcegi2GwBuBDOM85Gziz-3eSlh4U2F_xMx',
        status: 'CONFIRMED',
        timestamp: Date.now(),
        note: '0.7 TON on-chain confirmed deposit',
      });
      fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
      console.log('✅ Local database.json updated!');
    }
  } catch (e) {
    console.warn('Local file update notice:', e.message);
  }

  console.log(`\n🎉 SUCCESS! Credited $${amountUsd} USD (+${powerGained.toLocaleString()} GH/s Power) to User ${user.telegram_id} (@${user.username || 'unknown'})!`);
}

run().catch(console.error);
