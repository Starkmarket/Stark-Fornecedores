-- Aplicativos de alerta conectados pelo lojista (Telegram, Discord, Slack, webhooks).
CREATE TABLE IF NOT EXISTS app_connections (
  account_id TEXT NOT NULL,
  app TEXT NOT NULL,
  config TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (account_id, app)
);
