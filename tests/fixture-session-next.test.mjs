import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { fixtureAccounts } from './fixtures/auth-accounts.mjs';

test('Next HTTP + PostgreSQL: 30 fixture accounts, professional offers, profile authorization and revocation', {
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
    // Exercise each isolated professional domain through actual Next.js HTTP and PostgreSQL.
    const professionalURL=origin+'/api/fixture/professionals';
    const action=(cookie,body,requestOrigin=origin)=>fetch(professionalURL,{method:'POST',
      headers:{origin:requestOrigin,'content-type':'application/json',...(cookie?{cookie}:{})},
      body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
    const list=(cookie,type,role)=>fetch(professionalURL+'?'+new URLSearchParams({type,role}),
      {headers:cookie?{cookie}:{},signal:AbortSignal.timeout(15000)});
    async function loginRole(index) {
      const fixture=fixtureAccounts[index];
      const response=await mutate('POST',{body:{login:fixture.login,password:fixture.password}});
      assert.equal(response.status,200);
      return response.headers.get('set-cookie').split(';')[0];
    }
    const owner=await loginRole(0), other=await loginRole(4);
    const driver=await loginRole(2), helper=await loginRole(3);
    const truck=await loginRole(1);
    for (const [type,professional,foreign,index,area] of [
      ['driver',driver,helper,2,'motorista'],['helper',helper,driver,3,'ajudante']
    ]) {
      const webpage=await fetch(origin+'/simulacao/profissionais?area='+area,{signal:AbortSignal.timeout(15000)});
      assert.equal(webpage.status,200);
      assert.match(await webpage.text(),type==='driver'?/Buscar contratos/:/Buscar diárias/);
      const id='fixture-http-'+type;
      const publish={action:'publish',type,id};
      const apply={action:'apply',type,id};
      const select={action:'select',type,id,professional:fixtureAccounts[index].id};
      assert.equal((await list(null,type,'company')).status,401);
      assert.equal((await list(truck,type,'company')).status,403);
      assert.equal((await action(null,publish)).status,401);
      assert.equal((await action(owner,publish,'https://example.invalid')).status,403);
      assert.equal((await action(owner,{...publish,actor:'fixture-account-30'})).status,400);
      assert.equal((await action(owner,publish)).status,201);
      assert.equal((await action(owner,publish)).status,409);
      assert.deepEqual((await (await list(other,type,'company')).json()).offers,[]);
      assert.equal((await action(foreign,apply)).status,403);
      assert.equal((await (await list(professional,type,type)).json()).offers.find(x=>x.id===id).state,'open');
      assert.equal((await action(professional,apply)).status,200);
      assert.equal((await action(professional,apply)).status,409);
      const mine=(await (await list(owner,type,'company')).json()).offers.find(x=>x.id===id);
      assert.deepEqual(mine.candidates,[fixtureAccounts[index].id]);
      assert.equal((await action(other,select)).status,403);
      assert.equal((await action(owner,select)).status,200);
      assert.equal((await action(owner,select)).status,409);
      const selected=(await (await list(professional,type,type)).json()).offers.find(x=>x.id===id);
      assert.deepEqual(selected,{id,state:'selected'});
      const ownerSelected=(await (await list(owner,type,'company')).json()).offers.find(x=>x.id===id);
      assert.equal(ownerSelected.selected,fixtureAccounts[index].id);
    }
    const publicationURL=origin+'/api/fixture/freight-publications';
    const publicationPage=await fetch(origin+'/simulacao/publicar-frete',{signal:AbortSignal.timeout(15000)});
    assert.equal(publicationPage.status,200);
    assert.match(await publicationPage.text(),/Publicar frete/);
    const publication={id:'TEST-publicacoesFrete-novo-12345678-1234-4234-8234-123456789abc',origin:'Origem fictícia',
      destination:'Destino fictício',vehicle:'Truck',body:'Baú',loadType:'Carga completa',
      weightVolume:'5 caixas fictícias',pickupDate:'2027-01-15',conditions:'Simulação'};
    const pub=(cookie,body,requestOrigin=origin)=>fetch(publicationURL,{method:body?'POST':'GET',
      headers:{origin:requestOrigin,...(cookie?{cookie}:{}),...(body?{'content-type':'application/json'}:{})},
      ...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)});
    assert.equal((await pub(null,publication)).status,401);
    assert.equal((await pub(driver,publication)).status,403);
    assert.equal((await pub(owner,publication,'https://example.invalid')).status,403);
    assert.equal((await pub(owner,{...publication,owner_id:'fixture-account-05'})).status,400);
    const published=await pub(owner,publication);
    assert.equal(published.status,201);
    assert.deepEqual((await published.json()).frete,publication);
    assert.equal((await pub(owner,publication)).status,409);
    assert.deepEqual((await (await pub(other)).json()).fretes,[]);
    assert.deepEqual((await (await pub(owner)).json()).fretes,[publication]);
    const search=await searchFreight(truck);
    assert.ok((await search.json()).fretes.some(f=>f.id===publication.id));
    assert.equal((await searchFreight(truck,'id='+publication.id)).status,200);
    for (const cookie of [owner,other,driver,helper,truck]) {
      assert.equal((await mutate('DELETE',{cookie})).status,200);
      assert.equal((await list(cookie,'driver','company')).status,401);
      assert.equal((await pub(cookie)).status,401);
    }
  } finally {
    if (app.exitCode === null && app.pid) {
      try { process.kill(-app.pid,'SIGTERM'); } catch (error) { if(error.code!=='ESRCH') throw error; }
    }
    app.stdout.destroy(); app.stderr.destroy();
  }
});
