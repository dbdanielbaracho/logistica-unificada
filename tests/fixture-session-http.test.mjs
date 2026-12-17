import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword } from '../lib/server/password-crypto.mjs';
import { createSessionService } from '../lib/server/session-lifecycle.mjs';
import { createFixtureSessionHandlers, fixtureDisabledResponse, fixtureModeEnabled } from '../lib/server/fixture-session-http.mjs';
import { fixtureAccounts } from './fixtures/auth-accounts.mjs';

const ttlMs = 3000;
const origin = 'http://localhost:3100';
function request(method, { cookie, body, url = '', requestOrigin = origin } = {}) {
  return new Request(origin + '/api/fixture/session' + url, {method, headers: {
    origin: requestOrigin, ...(cookie ? {cookie} : {}), ...(body !== undefined ? {'content-type':'application/json'} : {})
  }, ...(body !== undefined ? {body: JSON.stringify(body)} : {})});
}
const body = fixture => ({login: fixture.login, password: fixture.password});
const cookieOf = response => response.headers.get('set-cookie')?.split(';')[0];

test('real configuration refuses production, Railway and default development', () => {
  assert.equal(fixtureModeEnabled({NODE_ENV:'development', LOGISTICA_FIXTURES:'1'}), true);
  for (const env of [{}, {NODE_ENV:'production', LOGISTICA_FIXTURES:'1'},
    {NODE_ENV:'development'}, {NODE_ENV:'development', LOGISTICA_FIXTURES:'1', RAILWAY_ENVIRONMENT_ID:'fixture'}])
    assert.equal(fixtureModeEnabled(env), false);
  assert.equal(fixtureDisabledResponse().status, 404);
});

test('login, session/roles, cross-area denial, rotation, expiry, logout, malformed requests', async () => {
  const a = fixtureAccounts[0], b = fixtureAccounts[1], multi = fixtureAccounts[29];
  const stored = new Map();
  for (const fixture of [a,b,multi]) stored.set(fixture.login, {id: fixture.id, passwordHash: await hashPassword(fixture.password)});
  const accounts = {
    findByLogin: async login => stored.get(login),
    listRoles: async id => fixtureAccounts.find(x=>x.id===id)?.areas ?? []
  };
  let now = 1000;
  const records = new Map();
  const repository = {insert:async r=>records.set(r.digest,r),findByDigest:async d=>records.get(d),
    revokeByDigest:async(d,t)=>{const r=records.get(d);if(r && r.revokedAt===null)r.revokedAt=t;}};
  const sessions = createSessionService(repository, {ttlMs,clock:()=>now});
  const handlers = createFixtureSessionHandlers(accounts,sessions,{ttlMs});
  assert.equal((await handlers.GET(request('GET'))).status,401);
  assert.equal((await handlers.POST(request('POST',{body:body(a),requestOrigin:'https://other.invalid'}))).status,403);
  assert.equal((await handlers.POST(request('POST',{body:{login:a.login,password:'wrong'}}))).status,401);
  for (const invalid of [{login:'real@example.org',password:'x'}, {login:a.login,password:'x'.repeat(4096)},
      {login:a.login,password:a.password,area:'empresa'}]) {
    assert.equal((await handlers.POST(request('POST',{body:invalid}))).status,400);
  }
  const login = await handlers.POST(request('POST',{body:body(a)}));
  assert.equal(login.status,200);
  assert.deepEqual(await login.json(),{simulacao:true,areas:['empresa']});
  const cookie = cookieOf(login);
  assert.match(login.headers.get('set-cookie'), /Secure; HttpOnly; SameSite=Strict/);
  assert.match(login.headers.get('cache-control'), /no-store/);
  assert.ok(!JSON.stringify([...records.values()]).includes(cookie.split('=')[1]));
  assert.equal((await handlers.GET(request('GET',{cookie,url:'?area=empresa'}))).status,200);
  assert.equal((await handlers.GET(request('GET',{cookie,url:'?area=motorista'}))).status,403);
  assert.equal((await handlers.GET(request('GET',{cookie,url:'?area=empresa&area=empresa'}))).status,400);
  assert.equal((await handlers.GET(request('GET',{cookie:cookie+'; '+cookie}))).status,401);
  const second = await handlers.POST(request('POST',{cookie,body:body(b)}));
  const nextCookie = cookieOf(second);
  assert.equal(second.status,200);
  assert.notEqual(cookie,nextCookie);
  assert.equal((await handlers.GET(request('GET',{cookie}))).status,401);
  assert.equal((await handlers.GET(request('GET',{cookie:nextCookie,url:'?area=empresa'}))).status,403);
  assert.equal((await handlers.DELETE(request('DELETE',{cookie:nextCookie,requestOrigin:'https://other.invalid'}))).status,403);
  const last = await handlers.POST(request('POST',{body:body(multi)}));
  assert.equal(last.status,200);
  assert.equal((await last.json()).areas.length,4);
  assert.equal((await handlers.GET(request('GET',{cookie:nextCookie}))).status,200);
  const logout = await handlers.DELETE(request('DELETE',{cookie:nextCookie}));
  assert.equal(logout.status,200);
  assert.match(logout.headers.get('set-cookie'), /Max-Age=0/);
  assert.equal((await handlers.GET(request('GET',{cookie:nextCookie}))).status,401);
  now = 4000;
  assert.equal((await handlers.GET(request('GET',{cookie:cookieOf(last)}))).status,401);
  assert.equal(records.size,3);
});

test('database failures deny access without leaking errors',async()=>{
  const handlers=createFixtureSessionHandlers({findByLogin:async()=>{throw Error('secret')}},
    {resolve:async()=>{throw Error('secret')},revoke:async()=>{throw Error('secret')}},{ttlMs});
  const response=await handlers.POST(request('POST',{body:body(fixtureAccounts[0])}));
  assert.equal(response.status,503);
  assert.deepEqual(await response.json(),{error:'indisponivel'});
  assert.equal((await handlers.GET(request('GET'))).status,503);
  assert.equal((await handlers.DELETE(request('DELETE',{cookie:'__Host-session='+Buffer.alloc(32).toString('base64url')}))).status,503);
});
