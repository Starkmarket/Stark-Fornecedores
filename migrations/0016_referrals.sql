-- Indique e ganhe: código por conta, indicações e comissões (50% de cada cobrança paga).
CREATE TABLE IF NOT EXISTS referral_codes (
  account_id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  pix_key TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS referrals (
  referred_id TEXT PRIMARY KEY,
  referrer_id TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS referrals_referrer ON referrals (referrer_id);
CREATE TABLE IF NOT EXISTS referral_commissions (
  id TEXT PRIMARY KEY,
  referrer_id TEXT NOT NULL,
  referred_id TEXT NOT NULL,
  ref TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at INTEGER NOT NULL,
  paid_at INTEGER,
  UNIQUE (referred_id, ref)
);
CREATE INDEX IF NOT EXISTS referral_comm_referrer ON referral_commissions (referrer_id, created_at DESC);
