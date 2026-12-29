import test from 'node:test';
import assert from 'node:assert/strict';
import {parseFixturePublication,createFixturePublicationHandler} from '../lib/server/fixture-freight-publication.mjs';
import {createFixtureFreightSearch} from '../lib/server/fixture-freight-search.mjs';
const payload={id:'TEST-publicacoesFrete-novo-12345678-1234-4234-8234-123456789abc',origin:'Origem fictícia',destination:'Destino fictício',vehicle:'Truck',body:'Baú',loadType:'Carga completa'};
test('fixture publication validation: fields, identifiers, dates and scope',()=>{
  assert.deepEqual(parseFixturePublication(payload),{...payload,weightVolume:null,pickupDate:null,conditions:null});
  for(const bad of [null,[],{...payload,id:'TEST-publicacoesFrete-01'},{...payload,owner_id:'fixture-attacker'},
    {...payload,origin:'São Paulo'},{...payload,destination:''},{...payload,vehicle:'invalid'},
    {...payload,body:'invalid'},{...payload,loadType:'invalid'},{...payload,pickupDate:'2027-02-30'},
    {...payload,pickupDate:'invalid'},{...payload,conditions:'a'.repeat(501)},{...payload,weightVolume:23},
    {...payload,weightVolume:'a\n'},{...payload,conditions:{}}])assert.equal(parseFixturePublication(bad),null);
  assert.equal(parseFixturePublication({...payload,pickupDate:'2028-02-29'}).pickupDate,'2028-02-29');
});
test('fixture publication HTTP: session, origin, ownership, retries, input and outage',async()=>{
  const items=new Map();let actor='fixture-company';
  const sessions={resolve:async()=>actor?{userId:actor}:null};
  const repo={list:async owner=>[...items.values()].filter(p=>p.owner===owner).map(({owner,...p})=>p),
    publish:async(owner,p)=>{if(owner==='fixture-driver')throw Error('forbidden');if(items.has(p.id))throw Error('duplicate');items.set(p.id,{...p,owner});return p;}};
  const handle=createFixturePublicationHandler(sessions,repo);
  const call=(body,origin='http://localhost:3100',url='http://localhost:3100/api/fixture/freight-publications')=>handle(new Request(url,{method:body===undefined?'GET':'POST',headers:{origin,'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}));
  assert.equal((await call(payload,'https://example.invalid')).status,403);
  assert.equal((await call(payload,undefined,'https://example.invalid')).status,403);
  assert.equal((await call({...payload,owner:'fixture-other'})).status,400);
  assert.equal((await call({...payload,conditions:'x'.repeat(5000)})).status,400);
  actor=null;assert.equal((await call(payload)).status,401);
  actor='fixture-driver';assert.equal((await call(payload)).status,403);
  actor='fixture-company';assert.equal((await call(payload)).status,201);
  assert.equal((await call(payload)).status,409);
  assert.equal((await (await call()).json()).fretes.length,1);
  actor='fixture-other';assert.deepEqual((await (await call()).json()).fretes,[]);
  assert.equal((await call(undefined,undefined,'http://localhost:3100/api/fixture/freight-publications?owner=fixture-company')).status,400);
  repo.list=async()=>{throw Error('database secret');};const outage=await call();assert.equal(outage.status,503);assert.deepEqual(await outage.json(),{error:'indisponivel'});
});
test('truck detail accepts new publication IDs, never arbitrary IDs',async()=>{
  const service=createFixtureFreightSearch({detail:async id=>({id})});
  assert.deepEqual(await service.detail(payload.id),{id:payload.id,simulacao:true});
  assert.equal(await service.detail('TEST-publicacoesFrete-novo-invalid'),null);
  assert.ok(await service.detail('TEST-publicacoesFrete-01'));
});
