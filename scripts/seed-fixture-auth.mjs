import pg from 'pg';
import { readFile } from 'node:fs/promises';
import { seedFreightFixtures } from '../tests/fixtures/freight-search-records.mjs';
import { seedFixtureAccounts } from '../tests/fixtures/auth-accounts.mjs';

if (process.env.LOGISTICA_FIXTURES !== '1' || process.env.RAILWAY_ENVIRONMENT || process.env.RAILWAY_ENVIRONMENT_ID)
  throw new Error('Seed requires isolated fixture environment');
const client = new pg.Client({host:'127.0.0.1', port:5432, database:'session_test',
  user:'session_test', password:'session_test', connectionTimeoutMillis:5000});
await client.connect();
try {
  for (const name of ['001_auth_sessions.sql', '002_auth_accounts.sql', '003_fixture_freight_search.sql', '004_fixture_professional.sql', '005_fixture_freight_publication.sql', '006_fixture_freight_negotiations.sql']) {
    await client.query(await readFile(new URL('../db/migrations/' + name, import.meta.url), 'utf8'));
  }
  await seedFixtureAccounts(client);
  await seedFreightFixtures(client);
  console.log('30 deterministic fictional accounts seeded into dedicated session_test database');
} finally { await client.end(); }
