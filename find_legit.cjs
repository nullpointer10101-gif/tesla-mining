const fs = require('fs');
const db = require('./server/data/database.json');
const { supabase } = require('./server/supabase.js');

async function findLegit() {
  const { data: supaDeps } = await supabase.from('deposits').select('*');
  const allDeps = supaDeps || db.deposits || [];

  console.log(`Total deposits in Supabase: ${allDeps.length}`);

  // Legitimate deposits:
  // 1. Initial seeds / manual credits by admin:
  //    - tgId 6831818519 ($5.10 USDC, $7.36 USDT)
  //    - tgId 5000366640 ($10 USDT manual DAVIOM21)
  //    - tgId 7635070205 ($3 USDT manual LORDARROW)
  //    - tgId 5577601372 ($3 USDT manual)
  //    - BACKFILL_8933704297 ($3.85)
  //    - BACKFILL_6909180225 ($5.00)
  //    - BACKFILL_681234567 ($5.00)
  //    - tgId 5536562325 (9 TON / $10.35 reassigned from on-chain tx)
  // 2. Real TON on-chain transfers (first occurrence of each unique valid TON tx hash):
  //    Check them against Toncenter or unique base64 hashes!

  // Let's inspect all unique users and their total deposits:
  const userMap = {};
  for (const d of allDeps) {
    const uid = String(d.telegram_id || d.telegramId);
    if (!userMap[uid]) {
      userMap[uid] = {
        uid,
        deposits: [],
        totalUsd: 0,
      };
    }
    userMap[uid].deposits.push(d);
    userMap[uid].totalUsd += Number(d.amount_usd || d.amountUsd || 0);
  }

  console.log(`Total unique user accounts with deposit records: ${Object.keys(userMap).length}`);
  for (const uid in userMap) {
    const u = userMap[uid];
    console.log(`\nUser ${uid} (Total: $${u.totalUsd.toFixed(2)}, count: ${u.deposits.length}):`);
    u.deposits.forEach(dep => {
      const net = dep.network;
      const tx = dep.tx_hash || dep.txHash;
      const amt = dep.amount_usd || dep.amountUsd;
      console.log(`   - [${net}] $${amt} | tx: ${tx}`);
    });
  }
}

findLegit().catch(console.error);

