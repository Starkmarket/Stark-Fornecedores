-- Indicação só conta quando o cadastro vem de IP diferente do de quem indicou.
CREATE TABLE IF NOT EXISTS account_ips (
  account_id TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  seen_at INTEGER NOT NULL,
  PRIMARY KEY (account_id, ip_hash)
);
CREATE INDEX IF NOT EXISTS idx_account_ips_hash ON account_ips(ip_hash);
