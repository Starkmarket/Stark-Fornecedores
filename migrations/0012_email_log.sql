-- Evita e-mails duplicados de cobrança (webhooks podem chegar mais de uma vez).
CREATE TABLE IF NOT EXISTS email_log (
  account_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  ref TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (account_id, kind, ref)
);
