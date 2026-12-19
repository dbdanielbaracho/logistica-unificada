import test from 'node:test';
import assert from 'node:assert/strict';
import { createFixtureProfessionalHandlers } from '../lib/server/fixture-professional-http.mjs';
import { createProfessionalSessionBoundary } from '../lib/server/professional-session-boundary.mjs';
const base='http://localhost:3100/api/fixture/professionals';
const token=n=>Buffer.alloc(32,n).toString('base64url');
const cookie=n=>'__Host-session='+token(n);
const users=['fixture-company','fixture-driver','fixture-helper','fixture-other','fixture-truck'];
const roles=['empresa','motorista','ajudante','empresa','caminhoneiro'];
const sessions={resolve:async value=>{const i=users.findIndex((_,i)=>token(i+1)===value);return i<0?null:{userId:users[i]};}};
const accounts={listRoles:async id=>[roles[users.indexOf(id)]]};
const post=(data,n=1,override={})=>new Request(base,{method:'POST',headers:{'Content-Type':'application/json',origin:'http://localhost:3100',...(n?{cookie:cookie(n)}:{}),...override},body:JSON.stringify(data)});
const get=(type,role,n=1)=>new Request(base+'?'+new URLSearchParams({type,role}),{headers:n?{cookie:cookie(n)}:{}});
for(const type of ['driver','helper']) {
  const prof=type==='driver'?2:3, wrong=type==='driver'?3:2;
  for(let i=0;i<30;i++)test(type+' HTTP synthetic lifecycle '+i,async()=>{
    const handlers=createFixtureProfessionalHandlers(createProfessionalSessionBoundary(sessions,accounts));
    const id='fixture-offer-'+i;
    const publish={action:'publish',type,id}, apply={action:'apply',type,id};
    const professional=users[prof-1], select={action:'select',type,id,professional};
    assert.equal((await handlers.POST(post(publish,0))).status,401);
    assert.equal((await handlers.POST(post(publish,prof))).status,403);
    assert.equal((await handlers.POST(post(publish,1,{origin:'https://example.invalid'}))).status,403);
    assert.equal((await handlers.POST(post({...publish,actor:users[0]}))).status,400);
    const response=await handlers.POST(post(publish));
    assert.equal(response.status,201);assert.match(response.headers.get('cache-control'),/no-store/);
    assert.equal((await response.json()).simulacao,true);
    assert.equal((await handlers.POST(post(publish))).status,409);
    assert.equal((await handlers.POST(post(apply,wrong))).status,403);
    assert.equal((await handlers.POST(post(select))).status,409);
    assert.equal((await handlers.POST(post(apply,prof))).status,200);
    assert.equal((await handlers.POST(post(apply,prof))).status,409);
    assert.equal((await handlers.POST(post(select,4))).status,403);
    assert.equal((await handlers.POST(post(select))).status,200);
    assert.equal((await handlers.POST(post(select))).status,409);
  });
}
test('read contract authorizes requested role and never accepts extra query parameters',async()=>{
  const accessed=[];
  const service={list:async(actor,type)=>{accessed.push({actor,type});return [{id:'fixture-offer',state:'open'}];}};
  const handler=createFixtureProfessionalHandlers(createProfessionalSessionBoundary(sessions,accounts,service));
  assert.equal((await handler.GET(get('driver','company',0))).status,401);
  assert.equal((await handler.GET(get('driver','company',2))).status,403);
  assert.equal((await handler.GET(get('driver','helper',3))).status,400);
  assert.equal((await handler.GET(new Request(base+'?type=driver&type=helper&role=company'))).status,400);
  const response=await handler.GET(get('helper','helper',3));
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{simulacao:true,offers:[{id:'fixture-offer',state:'open'}]});
  assert.deepEqual(accessed,[{actor:{id:'fixture-helper',role:'helper'},type:'helper'}]);
});
test('strict body and generic failure handling',async()=>{
  const handler=createFixtureProfessionalHandlers(async()=>{throw new Error('sensitive database detail');});
  const value={action:'publish',type:'driver',id:'fixture-offer'};
  for(const data of [{...value,id:'real-id'},{...value,professional:'fixture-other'},{...value,id:'fixture-x\n'},null,[],{...value,id:'fixture-'+('a'.repeat(3000))}])
    assert.equal((await handler.POST(post(data))).status,400);
  const response=await handler.POST(post(value));
  assert.equal(response.status,503);
  assert.deepEqual(await response.json(),{error:'indisponivel'});
});
