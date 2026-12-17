import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { fixtureAccounts } from './fixtures/auth-accounts.mjs';

test('Next HTTP + PostgreSQL: 30 fixture accounts, profile authorization and revocation', {
  skip: process.env.FIXTURE_NEXT_TEST !== '1', timeout: 180000
}, async () => {
  const port = 3100;
  const origin = 'http://localhost:' + port;
  const endpoint = origin + '/api/fixture/session';
  let output = '';
  const app = spawn(process.execPath, ['node_modules/next/dist/bin/next','dev','--hostname','localhost','--port',String(port)], {
    env: {...process.env,NODE_ENV:'development',LOGISTICA_FIXTURES:'1',NEXT_TELEMETRY_DISABLED:'1'},
    stdio:['ignore','pipe','pipe'],detached:true
  });
  app.stdout.on('data', d => { output = (output + d.toString()).slice(-5000); });
  app.stderr.on('data', d => { output = (output + d.toString()).slice(-5000); });
  const get = (cookie, query = '') => fetch(endpoint + query, {headers:cookie ? {cookie} : {},signal:AbortSignal.timeout(15000)});
  const mutate = (method, options = {}) => fetch(endpoint,{
    method, headers:{origin, ...(options.cookie ? {cookie:options.cookie} : {}),
      ...(options.body ? {'content-type':'application/json'} : {})},
    ...(options.body ? {body:JSON.stringify(options.body)} : {}), signal:AbortSignal.timeout(15000)
  });
  try {
    let ready = false;
    for (let i=0;i<40;i++) {
      if (app.exitCode !== null) break;
      try {
        const response = await fetch(origin + '/api/health',{signal:AbortSignal.timeout(3000)});
        if (response.ok) { ready = true; break; }
      } catch {}
      await delay(500);
    }
    assert.ok(ready,'Next dev unavailable: '+output);
    const page = await fetch(origin + '/simulacao/conta',{signal:AbortSignal.timeout(15000)});
    assert.equal(page.status,200);
    assert.match(await page.text(), /Simulação isolada/);
    assert.equal((await get()).status,401);
    const freightURL=origin+'/api/fixture/freights';
    const freightQuery=new URLSearchParams({origem:'Origem fictícia',raio:'100'}).toString();
    const searchFreight=(cookie,query=freightQuery)=>fetch(freightURL+'?'+query,{headers:cookie?{cookie}:{},signal:AbortSignal.timeout(15000)});
    assert.equal((await searchFreight()).status,401);
    const freightPage=await fetch(origin+'/simulacao/fretes',{signal:AbortSignal.timeout(15000)});
    assert.equal(freightPage.status,200);
    assert.match(await freightPage.text(),/Buscar fretes/);
    const cookies = new Set();
    for (const fixture of fixtureAccounts) {
      const response=await mutate('POST',{body:{login:fixture.login,password:fixture.password}});
      assert.equal(response.status,200,fixture.id+' login');
      const payload=await response.json();
      assert.deepEqual([...payload.areas].sort(),[...fixture.areas].sort());
      assert.equal(payload.simulacao,true);
      const header=response.headers.get('set-cookie');
      assert.match(header,/Secure; HttpOnly; SameSite=Strict/);
      const cookie=header.split(';')[0];
      assert.ok(!cookies.has(cookie)); cookies.add(cookie);
      const persisted=await get(cookie);
      assert.equal(persisted.status,200);
      assert.deepEqual([...(await persisted.json()).areas].sort(),[...fixture.areas].sort());
      for (const role of ['empresa','caminhoneiro','motorista','ajudante']) {
        const result=await get(cookie,'?area='+role);
        assert.equal(result.status,fixture.areas.includes(role)?200:403,fixture.id+' '+role);
      }
      const freights=await searchFreight(cookie);
      assert.equal(freights.status,fixture.areas.includes('caminhoneiro')?200:403);
      if(freights.ok){
        const data=await freights.json();
        assert.equal(data.simulacao,true);assert.ok(data.fretes.length>0);
        assert.equal((await searchFreight(cookie,'id='+data.fretes[0].id)).status,200);
        assert.equal((await searchFreight(cookie,freightQuery+'&raio=50')).status,400);
      }
      assert.equal((await mutate('DELETE',{cookie})).status,200);
      assert.equal((await searchFreight(cookie)).status,401);
      assert.equal((await get(cookie)).status,401);
    }
    assert.equal(cookies.size,30);
    assert.equal((await mutate('POST',{body:{login:fixtureAccounts[0].login,password:'incorrect'}})).status,401);
    assert.equal((await mutate('POST',{body:{login:'not-a-fixture@example.invalid',password:'fake'}})).status,400);
  } finally {
    if (app.exitCode === null && app.pid) {
      try { process.kill(-app.pid,'SIGTERM'); } catch (error) { if(error.code!=='ESRCH') throw error; }
    }
    app.stdout.destroy(); app.stderr.destroy();
  }
});
