-- ============================================================
-- TESLA MINING / NEURON FARM - SUPABASE DATABASE SCHEMA
-- Paste this script into Supabase SQL Editor and click RUN
-- ============================================================

-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS users (
  telegram_id TEXT PRIMARY KEY,
  username TEXT,
  full_name TEXT,
  usd_balance NUMERIC(14, 6) DEFAULT 0.0,
  tokens NUMERIC(18, 6) DEFAULT 0.0,
  power BIGINT DEFAULT 10000,
  is_agent_active BOOLEAN DEFAULT TRUE,
  agent_started_at BIGINT DEFAULT (extract(epoch from now()) * 1000)::BIGINT,
  agent_expires_at BIGINT,
  last_harvest_at BIGINT DEFAULT (extract(epoch from now()) * 1000)::BIGINT,
  total_deposited_usd NUMERIC(14, 4) DEFAULT 0.0,
  total_withdrawn_usd NUMERIC(14, 4) DEFAULT 0.0,
  total_reinvested_usd NUMERIC(14, 4) DEFAULT 0.0,
  referral_code TEXT UNIQUE,
  referred_by TEXT,
  created_at BIGINT DEFAULT (extract(epoch from now()) * 1000)::BIGINT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. DEPOSITS TABLE
CREATE TABLE IF NOT EXISTS deposits (
  id TEXT PRIMARY KEY,
  telegram_id TEXT REFERENCES users(telegram_id) ON DELETE CASCADE,
  network TEXT NOT NULL,
  amount_usd NUMERIC(14, 4) NOT NULL,
  tx_hash TEXT,
  status TEXT DEFAULT 'CONFIRMED',
  created_at BIGINT DEFAULT (extract(epoch from now()) * 1000)::BIGINT
);

-- 3. PAYOUTS TABLE
CREATE TABLE IF NOT EXISTS payouts (
  id TEXT PRIMARY KEY,
  telegram_id TEXT REFERENCES users(telegram_id) ON DELETE CASCADE,
  network TEXT NOT NULL,
  address TEXT NOT NULL,
  amount_usd NUMERIC(14, 4) NOT NULL,
  status TEXT DEFAULT 'PROCESSING',
  tx_hash TEXT,
  created_at BIGINT DEFAULT (extract(epoch from now()) * 1000)::BIGINT
);

-- 4. TRANSACTIONS TABLE
CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  telegram_id TEXT REFERENCES users(telegram_id) ON DELETE CASCADE,
  type TEXT NOT NULL, -- POWER_PURCHASE, TOKEN_SELL, REINVEST
  amount_usd NUMERIC(14, 6),
  tokens_sold NUMERIC(18, 6),
  usd_gained NUMERIC(14, 6),
  power_gained BIGINT,
  bonus_power BIGINT DEFAULT 0,
  created_at BIGINT DEFAULT (extract(epoch from now()) * 1000)::BIGINT
);

-- 5. REFERRALS TABLE
CREATE TABLE IF NOT EXISTS referrals (
  id TEXT PRIMARY KEY,
  referrer_id TEXT NOT NULL,
  referred_id TEXT NOT NULL,
  name TEXT,
  level INT DEFAULT 1,
  commission_earned_tokens NUMERIC(18, 4) DEFAULT 0,
  commission_earned_usd NUMERIC(14, 4) DEFAULT 0,
  joined_at BIGINT DEFAULT (extract(epoch from now()) * 1000)::BIGINT
);

-- 6. TASKS TABLE
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  reward TEXT NOT NULL,
  type TEXT NOT NULL,
  target NUMERIC(14, 2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indices for rapid querying
CREATE INDEX IF NOT EXISTS idx_users_referred_by ON users(referred_by);
CREATE INDEX IF NOT EXISTS idx_deposits_telegram_id ON deposits(telegram_id);
CREATE INDEX IF NOT EXISTS idx_payouts_telegram_id ON payouts(telegram_id);
CREATE INDEX IF NOT EXISTS idx_transactions_telegram_id ON transactions(telegram_id);
CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON referrals(referrer_id);

-- 7. CAMPAIGNS TABLE (tracking links)
CREATE TABLE IF NOT EXISTS campaigns (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  note TEXT DEFAULT '',
  clicks BIGINT DEFAULT 0,
  created_at BIGINT DEFAULT (extract(epoch from now()) * 1000)::BIGINT
);

-- Enable Row Level Security (optional for API backend service role)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;

-- Allow service role full access
CREATE POLICY IF NOT EXISTS "Service role full access on users" ON users FOR ALL USING (true);
CREATE POLICY IF NOT EXISTS "Service role full access on deposits" ON deposits FOR ALL USING (true);
CREATE POLICY IF NOT EXISTS "Service role full access on payouts" ON payouts FOR ALL USING (true);
CREATE POLICY IF NOT EXISTS "Service role full access on transactions" ON transactions FOR ALL USING (true);
CREATE POLICY IF NOT EXISTS "Service role full access on referrals" ON referrals FOR ALL USING (true);
CREATE POLICY IF NOT EXISTS "Service role full access on tasks" ON tasks FOR ALL USING (true);
CREATE POLICY IF NOT EXISTS "Service role full access on campaigns" ON campaigns FOR ALL USING (true);

