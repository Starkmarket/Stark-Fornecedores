-- Ciclo de cobrança da assinatura: mensal (padrão) ou anual (50% de desconto).
ALTER TABLE subscriptions ADD COLUMN cycle TEXT NOT NULL DEFAULT 'month';
