import { Pool } from 'pg';
import { createAccountRepository } from '../../../../../lib/server/auth-account-repository.mjs';
import { createFixtureFreightRepository } from '../../../../../lib/server/fixture-freight-search.mjs';
import { createFixtureFreightHandler } from '../../../../../lib/server/fixture-freight-http.mjs';
import { fixtureDisabledResponse, fixtureModeEnabled } from '../../../../../lib/server/fixture-session-http.mjs';
import { createSessionService } from '../../../../../lib/server/session-lifecycle.mjs';
import { createSqlSessionRepository } from '../../../../../lib/server/session-sql-repository.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
let pool: Pool | undefined;
export async function GET(request: Request) {
  if (!fixtureModeEnabled(process.env)) return fixtureDisabledResponse();
  pool ??= new Pool({host:'127.0.0.1',port:5432,database:'session_test',user:'session_test',password:'session_test',
    max:4,connectionTimeoutMillis:2000,statement_timeout:3000});
  const handler=createFixtureFreightHandler(createSessionService(createSqlSessionRepository(pool),{ttlMs:1800000}),
    createAccountRepository(pool),createFixtureFreightRepository(pool));
  return handler(request);
}
