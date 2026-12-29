import { Pool } from 'pg';
import { createFixturePublicationHandler, createFixturePublicationRepository } from '../../../../../lib/server/fixture-freight-publication.mjs';
import { fixtureDisabledResponse, fixtureModeEnabled } from '../../../../../lib/server/fixture-session-http.mjs';
import { createSessionService } from '../../../../../lib/server/session-lifecycle.mjs';
import { createSqlSessionRepository } from '../../../../../lib/server/session-sql-repository.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
let pool:Pool|undefined;
async function handle(request:Request) {
  if(!fixtureModeEnabled(process.env))return fixtureDisabledResponse();
  pool ??= new Pool({host:'127.0.0.1',port:5432,database:'session_test',user:'session_test',password:'session_test',
    max:4,connectionTimeoutMillis:2000,statement_timeout:3000});
  return createFixturePublicationHandler(createSessionService(createSqlSessionRepository(pool),{ttlMs:1800000}),createFixturePublicationRepository(pool))(request);
}
export async function GET(request:Request){return handle(request);}
export async function POST(request:Request){return handle(request);}
