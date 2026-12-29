import {Pool} from 'pg';
import {createFixtureOperationsHandler,createFixtureOperationsRepository} from '../../../../../lib/server/fixture-operations.mjs';
import {fixtureDisabledResponse,fixtureModeEnabled} from '../../../../../lib/server/fixture-session-http.mjs';
import {createSessionService} from '../../../../../lib/server/session-lifecycle.mjs';
import {createSqlSessionRepository} from '../../../../../lib/server/session-sql-repository.mjs';
import {readSessionCookie} from '../../../../../lib/server/session-cookie-boundary.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
let pool:Pool|undefined;
export async function GET(request:Request) {
  if(!fixtureModeEnabled(process.env))return fixtureDisabledResponse();
  pool ??= new Pool({host:'127.0.0.1',port:5432,database:'session_test',user:'session_test',password:'session_test',
    max:4,connectionTimeoutMillis:2000,statement_timeout:3000});
  const sessions=createSessionService(createSqlSessionRepository(pool),{ttlMs:1800000});
  return createFixtureOperationsHandler((header:string|null)=>sessions.resolve(readSessionCookie(header)),
    createFixtureOperationsRepository(pool))(request);
}
