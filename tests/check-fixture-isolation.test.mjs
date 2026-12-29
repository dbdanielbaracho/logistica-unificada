import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkFixtureIsolation, fixtureProbePaths } from '../scripts/check-fixture-isolation.mjs';

const known = [
  '/api/fixture/session', '/api/fixture/freights', '/api/fixture/freight-publications',
  '/api/fixture/freight-negotiations', '/api/fixture/professionals',
  '/simulacao/conta', '/simulacao/fretes', '/simulacao/publicar-frete',
  '/simulacao/profissionais', ...['empresa','motorista','ajudante'].map(x=>'/simulacao/profissionais?area='+x)
];

test('covers every current simulation surface including valid professional areas', () => {
  const paths = fixtureProbePaths();
  for (const path of known) assert.ok(paths.includes(path), path);
  assert.equal(new Set(paths).size, paths.length);
  assert.ok(Object.isFrozen(paths));
});

test('future static fixture routes enter the probe inventory; unsupported dynamic routes fail closed', () => {
  const root = mkdtempSync(join(tmpdir(), 'logistica-isolation-'));
  try {
    for (const [dir, filename] of [['api/fixture/new-route','route.ts'],['simulacao/another-page','page.tsx']]) {
      const folder = join(root, dir);
      mkdirSync(folder, { recursive:true });
      writeFileSync(join(folder, filename), '');
    }
    assert.deepEqual(fixtureProbePaths(root), ['/api/fixture/new-route','/simulacao/another-page']);
    mkdirSync(join(root, 'simulacao/[id]'));
    assert.throws(()=>fixtureProbePaths(root), /Unsupported simulation route segment/);
  } finally { rmSync(root, { recursive:true, force:true }); }
});

test('404 probes are credentialless, read-only, independent and release responses', async () => {
  const seen = []; let canceled=0;
  const result = await checkFixtureIsolation('https://example.org', async (url, options) => {
    seen.push(url.pathname+url.search);
    assert.equal(url.origin,'https://example.org');
    assert.equal(options.method,'GET');
    assert.equal(options.redirect,'error');
    assert.equal(options.credentials,'omit');
    assert.equal(options.cache,'no-store');
    assert.equal(options.body,undefined);
    assert.equal(options.headers.cookie,undefined);
    assert.equal(options.headers.authorization,undefined);
    return {status:404, body:{cancel:async()=>{canceled++;},text:async()=>{throw Error('must not read');}}};
  });
  assert.equal(result.checked,fixtureProbePaths().length);
  assert.equal(canceled,result.checked);
  assert.deepEqual(seen.sort(), [...fixtureProbePaths()]);
});

test('all failures reported in one cycle, including leaked 200, auth 401, redirect and server errors', async () => {
  const seen=[]; let canceled=0;
  await assert.rejects(checkFixtureIsolation('https://example.org', async url=>{
    const path=url.pathname; seen.push(path+url.search);
    if(path==='/api/fixture/session') throw Error('internal details must be redacted');
    const status=path==='/api/fixture/freights'?200:path==='/api/fixture/professionals'?401:
      path==='/simulacao/conta'?307:path==='/simulacao/fretes'?500:404;
    return {status,body:{cancel:async()=>{canceled++;}}};
  }), error=>{
    for(const piece of ['freights (HTTP 200)','professionals (HTTP 401)','conta (HTTP 307)','fretes (HTTP 500)','session (request or stream failed)'])
      assert.ok(error.message.includes(piece),piece);
    assert.doesNotMatch(error.message,/internal details/);
    return true;
  });
  assert.equal(seen.length,fixtureProbePaths().length);
  assert.equal(canceled,seen.length-1);
});

test('public verifier refuses invalid origins; loopback HTTP requires explicit opt-in',async()=>{
  let calls=0;
  const fetcher=async()=>{calls++;return {status:404};};
  for(const origin of ['http://example.org','http://127.0.0.1:3100','https://user:pass@example.org',
    'https://example.org/base','https://example.org/?q=x','https://example.org/#anchor'])
    await assert.rejects(checkFixtureIsolation(origin,fetcher),/Expected a bare HTTPS origin/);
  assert.equal(calls,0);
  await assert.rejects(checkFixtureIsolation('http://example.org',fetcher,{allowLoopback:true}));
  assert.equal(calls,0);
  await checkFixtureIsolation('http://127.0.0.1:3100',fetcher,{allowLoopback:true});
  assert.equal(calls,fixtureProbePaths().length);
});

test('isolation cannot disappear from production build or either external monitor target',async()=>{
  const {readFile}=await import('node:fs/promises');
  const ci=await readFile(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8');
  const external=await readFile(new URL('../.github/workflows/external-health.yml',import.meta.url),'utf8');
  const gate=ci.indexOf('run: node --test tests/fixture-isolation-production.test.mjs');
  assert.ok(gate>ci.indexOf('run: npm run build') && ci.indexOf('run: npm run build')>=0);
  assert.match(ci,/FIXTURE_PRODUCTION_TEST: '1'/);
  const jobs=external.split(/^  (?=[a-z][a-z-]*-health:\s*$)/m).slice(1);
  assert.equal(jobs.length,2);
  assert.match(jobs[0],/https:\/\/logistica-web-production-cfbeefaa\.up\.railway\.app/);
  assert.match(jobs[1],/https:\/\/lu\.predibeacon\.com/);
  for(const job of jobs){
    assert.match(job,/if: always\(\)/);
    assert.equal((job.match(/run: node scripts\/check-fixture-isolation\.mjs/g)||[]).length,1);
    assert.doesNotMatch(job,/secrets\./);
  }
});
