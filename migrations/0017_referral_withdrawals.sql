-- Saque de comissões de indicação direto pelo painel.
CREATE TABLE IF NOT EXISTS referral_withdrawals (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  pix_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'requested',
  created_at INTEGER NOT NULL,
  paid_at INTEGER
);
CREATE INDEX IF NOT EXISTS referral_wd_acct ON referral_withdrawals (account_id, created_at DESC);
ALTER TABLE referral_commissions ADD COLUMN withdrawal_id TEXT;
