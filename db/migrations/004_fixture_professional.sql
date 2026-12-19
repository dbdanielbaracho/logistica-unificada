-- Dedicated fixture database only; no contract, charge, or real personal data.
BEGIN;
CREATE TABLE fixture_professional_offers (
  kind text NOT NULL CHECK (kind IN ('driver', 'helper')),
  id text NOT NULL CHECK (id ~ '^fixture-[a-z0-9-]+$' AND length(id) <= 128),
  owner_id text NOT NULL REFERENCES auth_accounts(id)
    CHECK (owner_id ~ '^fixture-[a-z0-9-]+$' AND length(owner_id) <= 128),
  selected_id text,
  PRIMARY KEY (kind, id)
);
CREATE TABLE fixture_professional_applications (
  kind text NOT NULL,
  offer_id text NOT NULL,
  professional_id text NOT NULL REFERENCES auth_accounts(id)
    CHECK (professional_id ~ '^fixture-[a-z0-9-]+$' AND length(professional_id) <= 128),
  PRIMARY KEY (kind, offer_id, professional_id),
  FOREIGN KEY (kind, offer_id) REFERENCES fixture_professional_offers(kind, id)
);
ALTER TABLE fixture_professional_offers ADD CONSTRAINT fixture_selected_application
  FOREIGN KEY (kind, id, selected_id)
  REFERENCES fixture_professional_applications(kind, offer_id, professional_id);
COMMIT;
