import { Pool } from 'pg';
import { createAccountRepository } from '../../../../../lib/server/auth-account-repository.mjs';
import { createFixtureSessionHandlers, fixtureDisabledResponse, fixtureModeEnabled } from '../../../../../lib/server/fixture-session-http.mjs';
import { createSessionService } from '../../../../../lib/server/session-lifecycle.mjs';
import { createSqlSessionRepository } from '../../../../../lib/server/session-sql-repository.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const ttlMs = 30 * 60 * 1000;
let pool: Pool | undefined;
function handlers() {
  // No DATABASE_URL, production credentials or remote database accepted.
  if (!fixtureModeEnabled(process.env)) return null;
  pool ??= new Pool({
    host: '127.0.0.1', port: 5432, database: 'session_test',
    user: 'session_test', password: 'session_test', max: 4,
    connectionTimeoutMillis: 2000, statement_timeout: 3000
  });
  return createFixtureSessionHandlers(createAccountRepository(pool),
    createSessionService(createSqlSessionRepository(pool), { ttlMs }), { ttlMs });
}
export async function GET(request: Request) {
  return handlers()?.GET(request) ?? fixtureDisabledResponse();
}
export async function POST(request: Request) {
  return handlers()?.POST(request) ?? fixtureDisabledResponse();
}
export async function DELETE(request: Request) {
  return handlers()?.DELETE(request) ?? fixtureDisabledResponse();
}
