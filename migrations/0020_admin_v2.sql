-- Admin v2: anotações internas por usuário.
CREATE TABLE IF NOT EXISTS admin_notes (
  account_id TEXT PRIMARY KEY,
  note TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS admin_audit_at ON admin_audit (at DESC);
