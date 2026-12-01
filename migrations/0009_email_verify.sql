ALTER TABLE accounts ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0;
UPDATE accounts SET email_verified=1;
CREATE TABLE IF NOT EXISTS email_tokens (
 token_hash TEXT PRIMARY KEY,
 account_id TEXT NOT NULL,
 expires_at INTEGER NOT NULL,
 created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS email_tokens_account ON email_tokens(account_id,created_at);
