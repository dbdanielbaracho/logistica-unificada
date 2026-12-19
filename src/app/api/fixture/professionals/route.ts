import { Pool } from 'pg';
import { createAccountRepository } from '../../../../../lib/server/auth-account-repository.mjs';
import { createSessionService } from '../../../../../lib/server/session-lifecycle.mjs';
import { createSqlSessionRepository } from '../../../../../lib/server/session-sql-repository.mjs';
import { fixtureModeEnabled, fixtureDisabledResponse } from '../../../../../lib/server/fixture-session-http.mjs';
import { createFixtureProfessionalPostgres } from '../../../../../lib/server/fixture-professional-postgres.mjs';
import { createProfessionalSessionBoundary } from '../../../../../lib/server/professional-session-boundary.mjs';
import { createFixtureProfessionalHandlers } from '../../../../../lib/server/fixture-professional-http.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
let pool: Pool | undefined;
function handlers() {
  if (!fixtureModeEnabled(process.env)) return null;
  pool ??= new Pool({host:'127.0.0.1',port:5432,database:'session_test',user:'session_test',
    password:'session_test',max:4,connectionTimeoutMillis:2000,statement_timeout:5000});
  const sessions=createSessionService(createSqlSessionRepository(pool),{ttlMs:1800000});
  return createFixtureProfessionalHandlers(createProfessionalSessionBoundary(
    sessions,createAccountRepository(pool),createFixtureProfessionalPostgres(pool)));
}
export async function GET(request: Request) {
  return handlers()?.GET(request) ?? fixtureDisabledResponse();
}
export async function POST(request: Request) {
  return handlers()?.POST(request) ?? fixtureDisabledResponse();
}
