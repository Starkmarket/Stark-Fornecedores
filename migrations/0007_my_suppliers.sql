CREATE TABLE IF NOT EXISTS my_suppliers (
 id TEXT PRIMARY KEY,
 account_id TEXT NOT NULL,
 name TEXT NOT NULL,
 contact TEXT NOT NULL DEFAULT '',
 link TEXT NOT NULL DEFAULT '',
 category TEXT NOT NULL DEFAULT '',
 lead_days INTEGER,
 note TEXT NOT NULL DEFAULT '',
 created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS my_suppliers_account ON my_suppliers(account_id,created_at);
