CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  document TEXT NOT NULL,
  pass_salt TEXT NOT NULL,
  pass_hash TEXT NOT NULL,
  niche TEXT,
  auto_answer INTEGER NOT NULL DEFAULT 0,
  quiz TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS subscriptions (
  account_id TEXT PRIMARY KEY,
  plan TEXT NOT NULL,
  method TEXT NOT NULL,              -- pix | card
  status TEXT NOT NULL,              -- pending | active | past_due | canceled
  applyfy_subscription_id TEXT,
  applyfy_transaction_id TEXT,
  webhook_token TEXT,
  renewal_url TEXT,
  paid_until INTEGER,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ml_connections (
  account_id TEXT PRIMARY KEY,
  ml_user_id TEXT,
  nickname TEXT,
  access_token TEXT,
  refresh_token TEXT,
  token_expires_at INTEGER
);
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  kind TEXT NOT NULL,                -- sale | question | review
  amount REAL,
  title TEXT,
  body TEXT,
  reply TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_acc ON events(account_id, created_at DESC);
