CREATE TABLE IF NOT EXISTS merchants (
  id TEXT PRIMARY KEY,
  ml_user_id TEXT UNIQUE,
  nickname TEXT,
  access_token TEXT,
  refresh_token TEXT,
  token_expires_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS suppliers (
  ml_seller_id TEXT PRIMARY KEY,
  nickname TEXT,
  level TEXT,
  score REAL NOT NULL,
  completed INTEGER,
  positive REAL,
  claims REAL,
  delayed REAL,
  cancellations REAL,
  category TEXT,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_suppliers_score ON suppliers(score DESC);
CREATE TABLE IF NOT EXISTS catalog (
  id TEXT PRIMARY KEY,
  merchant_id TEXT NOT NULL,
  source_item_id TEXT NOT NULL,
  source_seller_id TEXT,
  title TEXT NOT NULL,
  source_price REAL NOT NULL,
  sale_price REAL NOT NULL,
  picture TEXT,
  published_item_id TEXT,
  status TEXT NOT NULL DEFAULT 'imported',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_catalog_merchant ON catalog(merchant_id);
