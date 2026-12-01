CREATE TABLE IF NOT EXISTS password_resets (
 token_hash TEXT PRIMARY KEY,
 account_id TEXT NOT NULL,
 expires_at INTEGER NOT NULL,
 created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS password_resets_account ON password_resets(account_id,created_at);
