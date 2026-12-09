-- Serviços avulsos vendidos depois do plano (configuração, lista de produtos, consultoria).
CREATE TABLE IF NOT EXISTS service_orders (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  service TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  tx_id TEXT,
  pix_code TEXT,
  contact TEXT,
  note TEXT,
  created_at INTEGER NOT NULL,
  paid_at INTEGER,
  delivered_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_service_orders_acct ON service_orders(account_id, created_at);
