-- Notificações dentro do painel (sino). Uma por (conta, tipo, referência).
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  ref TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  link TEXT NOT NULL DEFAULT '#inicio',
  created_at INTEGER NOT NULL,
  read_at INTEGER,
  UNIQUE (account_id, kind, ref)
);
CREATE INDEX IF NOT EXISTS notifications_acct ON notifications (account_id, created_at DESC);
