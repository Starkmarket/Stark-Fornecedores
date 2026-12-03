-- Painel admin: banimento de contas, sessões do admin, auditoria e configurações da plataforma.
ALTER TABLE accounts ADD COLUMN banned INTEGER NOT NULL DEFAULT 0;
ALTER TABLE accounts ADD COLUMN ban_reason TEXT;
ALTER TABLE accounts ADD COLUMN banned_at INTEGER;
CREATE INDEX IF NOT EXISTS accounts_banned ON accounts (banned);
CREATE INDEX IF NOT EXISTS accounts_created ON accounts (created_at DESC);

-- Só o hash do token fica no banco; o token em si vive no cookie do admin.
CREATE TABLE IF NOT EXISTS admin_sessions (
  id TEXT PRIMARY KEY,
  csrf TEXT NOT NULL,
  ua_hash TEXT NOT NULL,
  ip TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_audit (
  id TEXT PRIMARY KEY,
  at INTEGER NOT NULL,
  action TEXT NOT NULL,
  target TEXT,
  detail TEXT,
  ip TEXT
);
CREATE INDEX IF NOT EXISTS admin_audit_at ON admin_audit (at DESC);

CREATE TABLE IF NOT EXISTS platform_settings (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
