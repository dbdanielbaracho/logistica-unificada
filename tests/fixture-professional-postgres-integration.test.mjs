import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { createAccountRepository } from '../lib/server/auth-account-repository.mjs';
import { createSessionService } from '../lib/server/session-lifecycle.mjs';
import { createSqlSessionRepository } from '../lib/server/session-sql-repository.mjs';
import { createProfessionalSessionBoundary } from '../lib/server/professional-session-boundary.mjs';
import { createFixtureProfessionalPostgres } from '../lib/server/fixture-professional-postgres.mjs';

test('PostgreSQL fixture professional sessions, persistence and concurrent selection', {
  skip: process.env.PROFESSIONAL_TEST_POSTGRES !== '1', timeout: 120000
}, async t => {
  // Deliberately ignore DATABASE_URL and never connect to a deployed database.
  assert.ok(!process.env.RAILWAY_ENVIRONMENT && !process.env.RAILWAY_ENVIRONMENT_ID);
  const { default: pg } = await import('pg');
  const config = {host:'127.0.0.1',port:5432,database:'session_test',user:'session_test',
    password:'session_test',connectionTimeoutMillis:5000,statement_timeout:5000,max:4};
  const schema = 'fixture_' + randomUUID().replaceAll('-','');
  const setup = new pg.Client(config);
  await setup.connect();
  let pool;
  let reopened;
  let now = 1000;
  const users = [
    ['fixture-company','empresa'], ['fixture-other','empresa'],
    ['fixture-driver','motorista'], ['fixture-driver-two','motorista'],
    ['fixture-helper','ajudante'], ['fixture-helper-two','ajudante'],
    ['fixture-truck','caminhoneiro']
  ];
  const pools = () => new pg.Pool({...config,options:'-c search_path=' + schema});
  const sessionsFor = p => createSessionService(createSqlSessionRepository(p),{ttlMs:10000,clock:()=>now});
  const boundary = p => createProfessionalSessionBoundary(sessionsFor(p),createAccountRepository(p),createFixtureProfessionalPostgres(p));
  const input = (action,type,id,professional) => ({action,type,id,professional});
  const cookies = {};
  try {
    await setup.query('CREATE SCHEMA ' + schema);
    await setup.query('SET search_path TO ' + schema);
    for (const migration of ['001_auth_sessions.sql','002_auth_accounts.sql','004_fixture_professional.sql']) {
      await setup.query(await readFile(new URL('../db/migrations/' + migration,import.meta.url),'utf8'));
    }
    for (const [id,role] of users) {
      // Unusable synthetic hash; this test intentionally exercises session issuance, not login.
      await setup.query('INSERT INTO auth_accounts(id,login,password_hash) VALUES($1,$2,$3)',
        [id,id+'@example.invalid','scrypt-v1:'+'0'.repeat(32)+':'+'0'.repeat(64)]);
      await setup.query('INSERT INTO auth_account_roles(account_id,role) VALUES($1,$2)',[id,role]);
    }
    pool = pools();
    for (const [id] of users) {
      const session = await sessionsFor(pool).issue(id);
      cookies[id] = '__Host-session=' + session.token;
    }
    const execute = boundary(pool);
    const call = (user,action,type,id,professional) => execute(cookies['fixture-'+user],input(action,type,id,professional));
    for (const type of ['driver','helper']) {
      const person = 'fixture-'+type;
      const otherPerson = person+'-two';
      const wrong = type === 'driver' ? 'helper' : 'driver';
      // 30 separate fixture offers in each professional domain, varying the lifecycle.
      for (let i=0;i<30;i++) await t.test(type+' lifecycle '+i, async () => {
        const id = 'fixture-offer-'+i;
        const owner = i%2===0 ? 'company' : 'other';
        const notOwner = owner==='company' ? 'other' : 'company';
        await assert.rejects(execute(null,input('publish',type,id)),/forbidden/);
        await assert.rejects(call(type,'publish',type,id),/forbidden/);
        await assert.rejects(call('truck','publish',type,id),/forbidden/);
        await call(owner,'publish',type,id);
        await assert.rejects(call(notOwner,'publish',type,id),/duplicate/);
        await assert.rejects(call(wrong,'apply',type,id),/forbidden/);
        await assert.rejects(call(owner,'select',type,id,person),/unavailable/);
        if (i%3===0) {
          const results=await Promise.allSettled([call(type,'apply',type,id),call(type,'apply',type,id)]);
          assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
          assert.match(results.find(r=>r.status==='rejected').reason.message,/duplicate/);
        } else {
          await call(type,'apply',type,id);
          await assert.rejects(call(type,'apply',type,id),/duplicate/);
        }
        await assert.rejects(call(notOwner,'select',type,id,person),/forbidden/);
        if (i%3===1) {
          await call(type+'-two','apply',type,id);
          const results=await Promise.allSettled([
            call(owner,'select',type,id,person),call(owner,'select',type,id,otherPerson)
          ]);
          assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
          assert.match(results.find(r=>r.status==='rejected').reason.message,/unavailable/);
        } else {
          assert.equal((await call(owner,'select',type,id,person)).professional,person);
        }
        await assert.rejects(call(type+'-two','apply',type,id),/unavailable/);
        await assert.rejects(call(owner,'select',type,id,person),/unavailable/);
      });
    }
    // The same IDs intentionally exist independently in both domains.
    const before = (await pool.query('SELECT kind,id,owner_id,selected_id FROM fixture_professional_offers ORDER BY kind,id')).rows;
    assert.equal(before.length,60);
    assert.ok(before.every(row=>row.selected_id?.startsWith('fixture-'+row.kind)));
    await pool.end();
    pool = undefined;
    reopened = pools();
    const after = (await reopened.query('SELECT kind,id,owner_id,selected_id FROM fixture_professional_offers ORDER BY kind,id')).rows;
    assert.deepEqual(after,before);
    const executeAfter = boundary(reopened);
    await assert.rejects(executeAfter(cookies['fixture-company'],input('publish','driver','fixture-offer-0')),/duplicate/);
    // Database-level constraint prevents selecting a non-applicant, even via a direct SQL mistake.
    await assert.rejects(reopened.query(
      "UPDATE fixture_professional_offers SET selected_id='fixture-helper' WHERE kind='driver' AND id='fixture-offer-0'"),
      error=>error.code==='23503');
    // Revocation and expiry remain enforced after reconnect.
    await sessionsFor(reopened).revoke(cookies['fixture-company'].split('=')[1]);
    await assert.rejects(executeAfter(cookies['fixture-company'],input('publish','driver','fixture-revoked')),/forbidden/);
    now=11000;
    await assert.rejects(executeAfter(cookies['fixture-other'],input('publish','helper','fixture-expired')),/forbidden/);
  } finally {
    if(pool) await pool.end();
    if(reopened) await reopened.end();
    await setup.end();
  }
});
