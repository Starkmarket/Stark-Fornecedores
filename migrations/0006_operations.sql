ALTER TABLE catalog ADD COLUMN previous_price REAL;
ALTER TABLE catalog ADD COLUMN source_stock INTEGER;
ALTER TABLE catalog ADD COLUMN stock_sync INTEGER NOT NULL DEFAULT 0;
ALTER TABLE catalog ADD COLUMN checked_at INTEGER;
ALTER TABLE catalog ADD COLUMN sync_error TEXT;
CREATE TABLE supplier_feedback (
 account_id TEXT NOT NULL,
 seller_id TEXT NOT NULL,
 stars INTEGER NOT NULL CHECK(stars BETWEEN 1 AND 5),
 note TEXT NOT NULL DEFAULT '',
 updated_at INTEGER NOT NULL,
 PRIMARY KEY(account_id,seller_id)
);
CREATE TABLE operation_notes (
 id TEXT PRIMARY KEY,
 account_id TEXT NOT NULL,
 title TEXT NOT NULL,
 body TEXT NOT NULL,
 created_at INTEGER NOT NULL
);
CREATE INDEX notes_account ON operation_notes(account_id,created_at);
