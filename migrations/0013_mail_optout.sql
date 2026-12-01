-- Preferência: não receber e-mails não essenciais (ativação, resumos, avisos).
ALTER TABLE accounts ADD COLUMN mail_optout INTEGER NOT NULL DEFAULT 0;
