import test from 'node:test';
import assert from 'node:assert/strict';
import { createFixtureFreightHandler } from '../lib/server/fixture-freight-http.mjs';
import { places,publications } from './fixtures/freight-search-records.mjs';
const token=Buffer.alloc(32,7).toString('base64url'),cookie='__Host-session='+token;
const sessions={resolve:async value=>value===token?{userId:'fixture'}:null};
const repository={location:async label=>places.find(x=>x.label===label),
  publications:async()=>publications.map(p=>{const {latitude,longitude}=places.find(l=>l.label===p.origin);return {...p,latitude,longitude};}),
  detail:async id=>publications.find(p=>p.id===id)};
const request=(query,header=cookie)=>new Request('http://localhost/api/fixture/freights?'+query,{headers:header?{cookie:header}:{}});
test('C02/C03 HTTP denies absent session and wrong role; allows documented filters and details',async()=>{
  const handler=createFixtureFreightHandler(sessions,{listRoles:async()=>['caminhoneiro']},repository);
  const denied=createFixtureFreightHandler(sessions,{listRoles:async()=>['empresa']},repository);
  const query=new URLSearchParams({origem:'Origem fictícia',raio:'100'}).toString();
  assert.equal((await handler(request(query,''))).status,401);
  assert.equal((await denied(request(query))).status,403);
  const response=await handler(request(query));
  assert.equal(response.status,200);assert.match(response.headers.get('cache-control'),/no-store/);
  const body=await response.json();assert.equal(body.simulacao,true);assert.ok(body.fretes.length>0);
  assert.equal((await handler(request('id='+body.fretes[0].id))).status,200);
  assert.equal((await handler(request('id=real'))).status,404);
  for(const invalid of [query+'&raio=50',query+'&unknown=1','origem=invalid','id=invalid&raio=50','raio=51'])
    assert.equal((await handler(request(invalid))).status,400);
});
