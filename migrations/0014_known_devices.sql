-- Dispositivos já vistos por conta (para avisar de acesso em dispositivo novo).
CREATE TABLE IF NOT EXISTS known_devices (
  account_id TEXT NOT NULL,
  fp TEXT NOT NULL,
  first_seen INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  PRIMARY KEY (account_id, fp)
);
