import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { checkFixtureIsolation } from '../scripts/check-fixture-isolation.mjs';

test('built Next production server disables every fixture page/API even with fixture opt-in', {
  skip: process.env.FIXTURE_PRODUCTION_TEST !== '1', timeout: 60000,
}, async () => {
  const port = 3110;
  const origin = 'http://127.0.0.1:' + port;
  const env = { ...process.env, NODE_ENV:'production', LOGISTICA_FIXTURES:'1', NEXT_TELEMETRY_DISABLED:'1' };
  // In production NODE_ENV must be sufficient; no reliance on Railway env flags.
  delete env.RAILWAY_ENVIRONMENT;
  delete env.RAILWAY_ENVIRONMENT_ID;
  const app = spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{
    env, stdio:'ignore', detached:true,
  });
  try {
    let ready=false;
    for(let i=0;i<40;i++){
      if(app.exitCode!==null)break;
      try {
        const r=await fetch(origin+'/api/health',{signal:AbortSignal.timeout(1000),redirect:'error'});
        const data=await r.json();
        if(r.status===200 && data.status==='ok' && data.service==='logistica-unificada'){ready=true;break;}
      }catch{}
      await delay(250);
    }
    assert.ok(ready,'Next production server unavailable');
    const result=await checkFixtureIsolation(origin,fetch,{allowLoopback:true});
    assert.ok(result.checked>=12);
    console.log('Production fixture isolation: '+result.checked+' probes returned 404');
  }finally{
    if(app.exitCode===null && app.pid){
      try {process.kill(-app.pid,'SIGTERM');} catch(error){if(error.code!=='ESRCH')throw error;}
    }
  }
});
