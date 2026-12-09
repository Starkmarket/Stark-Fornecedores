-- Várias lojas por conta: cada loja é uma linha em accounts com parent_id apontando para a conta principal.
ALTER TABLE accounts ADD COLUMN parent_id TEXT;
CREATE INDEX IF NOT EXISTS idx_accounts_parent ON accounts(parent_id);
