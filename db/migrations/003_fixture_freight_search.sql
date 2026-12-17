BEGIN;
CREATE TABLE fixture_freight_locations (
  label text PRIMARY KEY CHECK (label LIKE '%fictícia%' OR label LIKE '%fictício%'),
  latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180)
);
CREATE TABLE fixture_freight_publications (
  id text PRIMARY KEY CHECK (id LIKE 'TEST-publicacoesFrete-%'),
  origin text NOT NULL REFERENCES fixture_freight_locations(label),
  destination text NOT NULL REFERENCES fixture_freight_locations(label),
  vehicle text NOT NULL CHECK (vehicle IN ('Rodotrem','Bitrem','Carreta LS','Carreta','Vanderleia','Truck','Bitruck')),
  body text NOT NULL CHECK (body IN ('Baú','Baú Frigorífico','Sider','Caçamba','Grade Baixa','Graneleiro','Prancha')),
  load_type text NOT NULL CHECK (load_type IN ('Carga completa','Complemento','Agregamento')),
  synthetic boolean NOT NULL DEFAULT true CHECK (synthetic IS TRUE)
);
CREATE INDEX fixture_freight_origin_idx ON fixture_freight_publications (origin);
CREATE INDEX fixture_freight_destination_idx ON fixture_freight_publications (destination);
COMMIT;
