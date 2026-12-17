BEGIN;
CREATE TABLE auth_accounts (
  id text PRIMARY KEY CHECK (length(btrim(id)) > 0),
  login text NOT NULL UNIQUE CHECK (length(btrim(login)) > 0),
  password_hash text NOT NULL CHECK (password_hash ~ '^scrypt-v1:[0-9a-f]{32}:[0-9a-f]{64}$')
);
CREATE TABLE auth_account_roles (
  account_id text NOT NULL REFERENCES auth_accounts(id),
  role text NOT NULL CHECK (role IN ('empresa','caminhoneiro','motorista','ajudante')),
  PRIMARY KEY (account_id, role)
);
COMMIT;
