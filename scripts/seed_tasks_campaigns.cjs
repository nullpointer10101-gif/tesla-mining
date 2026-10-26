/**
 * seed_tasks_campaigns.cjs
 * Run: node scripts/seed_tasks_campaigns.cjs
 *
 * Seeds all default tasks to Supabase tasks table so they survive redeployments.
 * Also checks the campaigns table exists.
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const defaultTasks = [
  { id: 'task_topup_5', title: 'Top Up Balance: ', rewardPower: 10000, category: 'other', icon: 'chip', target: 5.0, active: true, clicks: 0, maxClicks: 0, link: null },
  { id: 'task_reinvest_5', title: 'Reinvest: ', rewardPower: 10000, category: 'other', icon: 'chip', target: 5.0, active: true, clicks: 0, maxClicks: 0, link: null },
  { id: 'task_join_tg', title: 'Join Tesla Mining Payouts Channel', rewardPower: 2000, category: 'follow', icon: 'telegram', target: 0, active: true, clicks: 0, maxClicks: 0, link: 'https://t.me/TeslaMiningPayouts' },
  { id: 'task_join_chat', title: 'Join Tesla Mining Community Chat', rewardPower: 1500, category: 'social', icon: 'telegram', target: 0, active: true, clicks: 0, maxClicks: 0, link: 'https://t.me/TeslaMiningChat' },
  { id: 'task_follow_twitter', title: 'Follow Tesla Mining on X (Twitter)', rewardPower: 1000, category: 'social', icon: 'twitter', target: 0, active: true, clicks: 0, maxClicks: 0, link: 'https://x.com/TeslaMiningFarm' },
  { id: 'task_invite_3', title: 'Invite 3 Friends', rewardPower: 15000, category: 'referral', icon: 'friends', target: 3, active: true, clicks: 0, maxClicks: 0, link: null },
  { id: 'task_invite_10', title: 'Invite 10 Friends', rewardPower: 50000, category: 'referral', icon: 'friends', target: 10, active: true, clicks: 0, maxClicks: 0, link: null },
  { id: 'task_invite_25', title: 'Invite 25 Friends', rewardPower: 150000, category: 'referral', icon: 'friends', target: 25, active: true, clicks: 0, maxClicks: 0, link: null },
];

async function run() {
  console.log('\n Seeding tasks to Supabase...\n');
  for (const task of defaultTasks) {
    const extra = { category: task.category, icon: task.icon, link: task.link, active: task.active, clicks: task.clicks, maxClicks: task.maxClicks };
    const row = { id: task.id, title: task.title, reward: String(task.rewardPower), type: JSON.stringify(extra), target: Number(task.target || 0) };
    const { error } = await supabase.from('tasks').upsert(row, { onConflict: 'id' });
    if (error) console.error('  FAIL ' + task.id + ':', error.message);
    else console.log('  OK ' + task.id + ' - ' + task.title);
  }

  console.log('\n Checking campaigns table...');
  const { error: campErr } = await supabase.from('campaigns').select('id').limit(1);
  if (campErr) console.warn('  WARN: campaigns table missing - run supabase_schema.sql in Supabase SQL Editor');
  else console.log('  OK campaigns table accessible');
  
  console.log('\nDone!');
}
run().catch(console.error);
