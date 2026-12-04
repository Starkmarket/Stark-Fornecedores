-- Conexão da loja Shopee (Shopee Open Platform v2). Uma loja por conta.
CREATE TABLE IF NOT EXISTS shopee_connections (
  account_id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL,
  shop_name TEXT,
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  token_expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
