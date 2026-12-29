BEGIN;
-- Mestre v19 E05/C04: simulated conversation only. Never accepts a freight or moves funds.
CREATE TABLE fixture_freight_threads (
  id uuid PRIMARY KEY,
  freight_id text NOT NULL REFERENCES fixture_freight_publications(id)
    CHECK (freight_id ~ '^TEST-publicacoesFrete-novo-[0-9a-f-]{36}$'),
  driver_id text NOT NULL REFERENCES auth_accounts(id) CHECK (driver_id ~ '^fixture-[a-z0-9-]+$'),
  UNIQUE (freight_id, driver_id)
);
CREATE TABLE fixture_freight_messages (
  id uuid PRIMARY KEY,
  thread_id uuid NOT NULL REFERENCES fixture_freight_threads(id),
  author text NOT NULL CHECK (author IN ('empresa','caminhoneiro')),
  price_cents integer CHECK (price_cents > 0),
  conditions text NOT NULL CHECK (length(conditions) <= 500),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  CHECK (price_cents IS NOT NULL OR length(btrim(conditions)) > 0)
);
CREATE INDEX fixture_freight_messages_history ON fixture_freight_messages(thread_id, created_at, id);
COMMIT;
