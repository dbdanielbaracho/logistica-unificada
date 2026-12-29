BEGIN;
ALTER TABLE fixture_freight_publications
  ADD COLUMN owner_id text REFERENCES auth_accounts(id),
  ADD COLUMN weight_volume text CHECK (length(weight_volume) <= 120),
  ADD COLUMN pickup_date date,
  ADD COLUMN conditions text CHECK (length(conditions) <= 500),
  ADD CONSTRAINT fixture_freight_owner CHECK (
    (owner_id IS NULL AND id ~ '^TEST-publicacoesFrete-(0[1-9]|[12][0-9]|30)$')
    OR (owner_id IS NOT NULL AND owner_id ~ '^fixture-[a-z0-9-]+$' AND id ~ '^TEST-publicacoesFrete-novo-[0-9a-f-]{36}$')
  );
CREATE INDEX fixture_freight_owner_idx ON fixture_freight_publications (owner_id);
COMMIT;
