-- ============================================================
-- REFERRAL RUSH CAMPAIGN - INDEPENDENT SUPABASE SCHEMA
-- ============================================================

-- 1. CAMPAIGN CONFIG
CREATE TABLE IF NOT EXISTS referral_campaigns (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'Referral Rush',
  tagline TEXT NOT NULL DEFAULT 'Real Friends. Real Rewards.',
  description TEXT NOT NULL DEFAULT 'Invite genuine friends. When they complete 3 Promoter tasks, unlock massive GRAM rewards!',
  enabled BOOLEAN DEFAULT TRUE,
  claims_paused BOOLEAN DEFAULT FALSE,
  min_qualifying_tasks INT DEFAULT 3,
  min_account_age_minutes INT DEFAULT 0,
  max_reward_per_user_gram NUMERIC(14, 4) DEFAULT 500.0,
  auto_reject_risk_threshold INT DEFAULT 85,
  starts_at BIGINT NOT NULL,
  ends_at BIGINT,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

-- 2. CAMPAIGN MILESTONES
CREATE TABLE IF NOT EXISTS campaign_milestones (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES referral_campaigns(id) ON DELETE CASCADE,
  target_referrals INT NOT NULL,
  reward_gram NUMERIC(14, 4) NOT NULL,
  title TEXT,
  badge TEXT,
  sort_order INT DEFAULT 0,
  active BOOLEAN DEFAULT TRUE,
  UNIQUE(campaign_id, target_referrals)
);

-- 3. CAMPAIGN REFERRALS
CREATE TABLE IF NOT EXISTS campaign_referrals (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES referral_campaigns(id) ON DELETE CASCADE,
  referrer_id TEXT NOT NULL,
  referred_id TEXT NOT NULL UNIQUE,
  referrer_username TEXT,
  referred_username TEXT,
  referred_full_name TEXT,
  source TEXT DEFAULT 'direct_link',
  status TEXT NOT NULL DEFAULT 'JOINED', -- JOINED, PENDING, QUALIFIED, VALID, REJECTED
  completed_tasks_count INT DEFAULT 0,
  risk_score INT DEFAULT 0,
  fraud_flags JSONB DEFAULT '[]'::jsonb,
  rejection_reason TEXT,
  ip_address TEXT,
  user_agent TEXT,
  joined_at BIGINT NOT NULL,
  qualified_at BIGINT,
  validated_at BIGINT,
  rejected_at BIGINT,
  updated_at BIGINT NOT NULL
);

-- 4. REFERRAL QUALIFICATIONS (Verified Promoter Task Completions)
CREATE TABLE IF NOT EXISTS referral_qualifications (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES referral_campaigns(id) ON DELETE CASCADE,
  referral_id TEXT NOT NULL REFERENCES campaign_referrals(id) ON DELETE CASCADE,
  referred_id TEXT NOT NULL,
  task_id TEXT NOT NULL,
  task_title TEXT NOT NULL,
  task_category TEXT NOT NULL,
  completed_at BIGINT NOT NULL,
  verified_by_server BOOLEAN DEFAULT TRUE,
  UNIQUE(referred_id, task_id)
);

-- 5. CAMPAIGN CLAIMS (Unique Milestone Claim Lock)
CREATE TABLE IF NOT EXISTS campaign_claims (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES referral_campaigns(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  milestone_id TEXT NOT NULL,
  milestone_target INT NOT NULL,
  reward_gram NUMERIC(14, 4) NOT NULL,
  valid_referrals_at_claim INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING_REVIEW', -- PENDING_REVIEW, APPROVED, REJECTED, PAID
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  UNIQUE(campaign_id, user_id, milestone_id)
);

-- 6. CAMPAIGN PAYOUTS
CREATE TABLE IF NOT EXISTS campaign_payouts (
  id TEXT PRIMARY KEY,
  claim_id TEXT NOT NULL UNIQUE REFERENCES campaign_claims(id) ON DELETE CASCADE,
  campaign_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  username TEXT,
  milestone_id TEXT NOT NULL,
  milestone_target INT NOT NULL,
  valid_referrals_count INT NOT NULL,
  reward_gram NUMERIC(14, 4) NOT NULL,
  payout_method TEXT NOT NULL, -- USDT_BEP20, GRAM_TON
  wallet_address TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING_REVIEW', -- PENDING_REVIEW, APPROVED, REJECTED, PAID
  admin_note TEXT,
  tx_hash TEXT,
  submitted_at BIGINT NOT NULL,
  reviewed_at BIGINT,
  paid_at BIGINT,
  updated_at BIGINT NOT NULL
);

-- 7. CAMPAIGN FRAUD REVIEWS
CREATE TABLE IF NOT EXISTS campaign_fraud_reviews (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL,
  referral_id TEXT,
  user_id TEXT NOT NULL,
  risk_score INT NOT NULL DEFAULT 0,
  flags JSONB DEFAULT '[]'::jsonb,
  details TEXT,
  status TEXT DEFAULT 'OPEN', -- OPEN, CLEARED, CONFIRMED_FRAUD
  reviewed_by TEXT,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

-- 8. CAMPAIGN AUDIT LOGS
CREATE TABLE IF NOT EXISTS campaign_audit_logs (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  details TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at BIGINT NOT NULL
);

-- Indices
CREATE INDEX IF NOT EXISTS idx_camp_ref_referrer ON campaign_referrals(referrer_id);
CREATE INDEX IF NOT EXISTS idx_camp_ref_status ON campaign_referrals(status);
CREATE INDEX IF NOT EXISTS idx_camp_qual_referred ON referral_qualifications(referred_id);
CREATE INDEX IF NOT EXISTS idx_camp_claims_user ON campaign_claims(user_id);
CREATE INDEX IF NOT EXISTS idx_camp_payouts_status ON campaign_payouts(status);
CREATE INDEX IF NOT EXISTS idx_camp_payouts_wallet ON campaign_payouts(wallet_address);
