CREATE TABLE IF NOT EXISTS fulfillment (
  account_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'forwarded',   -- forwarded | delivered
  note TEXT,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (account_id, order_id)
);
