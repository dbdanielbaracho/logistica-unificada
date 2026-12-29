import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { parseNegotiation,createNegotiationHandler,createNegotiationRepository } from '../lib/server/fixture-freight-negotiations.mjs';

const freightId='TEST-publicacoesFrete-novo-'+randomUUID();
const offer={id:randomUUID(),freightId,threadId:null,priceCents:10000,conditions:'Teste'};
const origin='http://localhost:3000';
const endpoint=origin+'/api/fixture/freight-negotiations';
const get=new Request(endpoint+'?freightId='+freightId);
const post=(body=offer,source=origin)=>new Request(endpoint,{method:'POST',headers:{origin:source,'content-type':'application/json'},body:JSON.stringify(body)});

test('Negotiation: strict synthetic identifiers, valid amounts, text and no user-controlled role or settlement',()=>{
  assert.deepEqual(parseNegotiation(offer),offer);
  for (const malformed of [null,[],false,undefined,1,'',{},
    ...[{id:null},{id:[offer.id]},{id:'x'},{threadId:2},{threadId:''},{freightId:'TEST-publicacoesFrete-01'},
      {freightId:offer.id},{freightId:null},{priceCents:0},{priceCents:0.01},{priceCents:'10'},
      {priceCents:Infinity},{priceCents:2147483648},{priceCents:-1},{priceCents:null,conditions:'   '},
      {conditions:[]},{conditions:'X'.repeat(501)},{conditions:'a\nb'},{conditions:'a\x00b'},
      {conditions:null},{accepted:true},{account_id:'fixture-other'},{author:'empresa'},
      {paymentId:offer.id},{threadId:undefined}].map(change=>({...offer,...change}))])
    assert.equal(parseNegotiation(malformed),null);
  for (const variant of [{priceCents:1,conditions:''},{priceCents:2147483647},{conditions:'x'.repeat(500)},
    {priceCents:null,threadId:randomUUID()}]) assert.ok(parseNegotiation({...offer,...variant}));
});

test('Negotiation HTTP: localhost, strict origin, session, limits, replay status, sanitized errors',async()=>{
  let actor='fixture-test',fault,created=true;
  const handler=createNegotiationHandler(async()=>({userId:actor}),{
    list:async(user,id)=>{assert.equal(user,actor);assert.equal(id,freightId);return [];},
    send:async(user,data)=>{if (fault) throw Error(fault);assert.equal(user,actor);return {message:data,created};}
  });
  assert.equal((await handler(new Request('https://example.invalid'))).status,403);
  assert.equal((await handler(post(offer,'https://example.invalid'))).status,403);
  for (const bad of [new Request(endpoint),new Request(get.url+'&freightId='+freightId),
    new Request(get.url+'&author=empresa'),post('x'.repeat(4100)),post(null),
    new Request(endpoint,{method:'POST',headers:{origin},body:'x'})]) assert.equal((await handler(bad)).status,400);
  actor='not-a-fixture';
  assert.equal((await handler(get)).status,401);
  actor='fixture-driver';
  const response=await handler(get);
  assert.match(response.headers.get('Cache-Control'),/no-store/);
  assert.deepEqual(await response.json(),{simulacao:true,messages:[]});
  assert.equal((await handler(post())).status,201);
  created=false;
  assert.equal((await handler(post())).status,200);
  for (const [reason,status] of [['forbidden',403],['conflict',409],['missing',404],['private-sql-info',503]]) {
    fault=reason;
    const failed=await handler(post());
    assert.equal(failed.status,status);
    assert.doesNotMatch(await failed.text(),/private-sql-info/);
  }
});

test('Negotiation SQL boundary: no self-proposal, unauthorized roles, missing freight and rollback',async()=>{
  let roles=['empresa','caminhoneiro'],owner='fixture-owner';
  const calls=[];
  const repository=createNegotiationRepository({connect:async()=>({
    async query(sql) {
      calls.push(sql);
      if (sql.startsWith('SELECT role')) return {rows:roles.map(role=>({role}))};
      if (sql.startsWith('SELECT owner_id')) return {rows:[{owner_id:owner}]};
      if (!['BEGIN','ROLLBACK'].includes(sql)) assert.fail('unexpected query '+sql);
    },
    release(){calls.push('released');}
  })});
  await assert.rejects(repository.send(owner,offer),/forbidden/);
  roles=['empresa'];
  await assert.rejects(repository.send('fixture-other',offer),/forbidden/);
  owner=null;
  await assert.rejects(repository.list('fixture-other',freightId),/missing/);
  roles=[];
  await assert.rejects(repository.list('fixture-helper',freightId),/forbidden/);
  assert.equal(calls.filter(x=>x==='ROLLBACK').length,4);
  assert.equal(calls.filter(x=>x==='released').length,4);
});
