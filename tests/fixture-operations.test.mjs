import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFixtureOperationsHandler,createFixtureOperationsRepository} from '../lib/server/fixture-operations.mjs';
const company='fixture-account-01';
const url='http://localhost:3100/api/fixture/operations';
const request=(cookie='good',target=url,method='GET')=>new Request(target,{method,headers:{cookie}});
test('E19 request only trusts server session and prevents actor override',async()=>{
  const calls=[];
  const handler=createFixtureOperationsHandler(cookie=>cookie==='good'?{userId:company}:null,
    {list:async id=>{calls.push(id);return {freights:[],contracts:[]};}});
  assert.equal((await handler(request('bad'))).status,401);
  assert.equal((await handler(request('good',url+'?owner=fixture-account-05'))).status,400);
  assert.equal((await handler(request('good','https://remote.invalid'))).status,403);
  assert.equal((await handler(request('good',url,'POST'))).status,400);
  const response=await handler(request());
  assert.equal(response.status,200);
  assert.match(response.headers.get('cache-control'),/no-store/);
  assert.deepEqual(await response.json(),{simulacao:true,freights:[],contracts:[]});
  assert.deepEqual(calls,[company]);
});
test('E19 denies foreign roles and redacts errors',async()=>{
  for(const [error,status] of [['forbidden',403],['db private details',503]]){
    const handler=createFixtureOperationsHandler(()=>({userId:company}),{list:async()=>{throw Error(error);}});
    const response=await handler(request());
    assert.equal(response.status,status);
    assert.doesNotMatch(await response.text(),/db private details/);
  }
});
test('E19 read-only snapshot is owner scoped and separates freight and professional data',async()=>{
  const statements=[];
  const client={query:async(sql,args)=>{
    statements.push({sql,args});
    if(sql.includes('auth_account_roles'))return {rowCount:1};
    if(sql.includes('fixture_freight_publications'))return {rows:[{id:'fixture-freight',proposals:1}]};
    if(sql.includes('fixture_professional_offers'))return {rows:[{kind:'driver',id:'fixture-contract',professional:'fixture-professional'}]};
    return {};
  },release:()=>statements.push({sql:'RELEASE'})};
  const repository=createFixtureOperationsRepository({connect:async()=>client});
  const result=await repository.list(company);
  assert.equal(result.freights[0].proposals,1);
  assert.equal(result.contracts[0].kind,'driver');
  assert.match(statements[0].sql,/READ ONLY/);
  for(const s of statements.slice(1,4))assert.deepEqual(s.args,[company]);
  assert.match(statements[2].sql,/p\.owner_id=\$1 AND p\.synthetic IS TRUE/);
  assert.match(statements[3].sql,/owner_id=\$1 AND selected_id IS NOT NULL/);
  assert.equal(statements.at(-2).sql,'COMMIT');
  assert.equal(statements.at(-1).sql,'RELEASE');
});
test('E19 unauthorized role rolls back without data queries',async()=>{
  const statements=[];
  const client={query:async sql=>{statements.push(sql);return {rowCount:0};},release:()=>statements.push('RELEASE')};
  const repository=createFixtureOperationsRepository({connect:async()=>client});
  await assert.rejects(repository.list(company),/forbidden/);
  assert.equal(statements.length,4);
  assert.equal(statements[2],'ROLLBACK');
  assert.equal(statements[3],'RELEASE');
});
