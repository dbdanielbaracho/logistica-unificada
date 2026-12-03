import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionAuthorization } from '../lib/server/session-authorization.mjs';
import { createSessionService } from '../lib/server/session-lifecycle.mjs';

test('30 isolated synthetic sessions enforce resource-specific permissions', async () => {
  const records = new Map();
  let time = 100;
  const sessions = createSessionService({
    async insert(r) { records.set(r.digest, r); },
    async findByDigest(d) { return records.get(d); },
    async revokeByDigest(d, now) { const r = records.get(d); if (r && r.revokedAt === null) r.revokedAt = now; }
  }, { ttlMs: 100, clock: () => time });
  const authorize = createSessionAuthorization(sessions, async (id, p, resource) =>
    p === 'test:read' && resource === id);
  for (let i = 0; i < 30; i++) {
    const id = 'synthetic-' + i;
    const { token } = await sessions.issue(id);
    assert.deepEqual(await authorize(token, 'test:read', id), { userId: id });
    assert.equal(await authorize(token, 'test:read', 'synthetic-' + ((i+1)%30)), null);
    assert.equal(await authorize(token, 'test:write', id), null);
    await sessions.revoke(token);
    assert.equal(await authorize(token, 'test:read', id), null);
  }
  const { token } = await sessions.issue('synthetic-expiry');
  time = 200;
  assert.equal(await authorize(token, 'test:read', 'synthetic-expiry'), null);
});
test('authorization denies malformed input, invalid sessions, nonboolean grants and dependency failures', async () => {
  const valid = { resolve: async () => ({ userId: 'synthetic' }) };
  for (const grant of [false, null, undefined, 1, 'true', {}]) {
    assert.equal(await createSessionAuthorization(valid, async () => grant)('token','read','resource'), null);
  }
  const deny = createSessionAuthorization({resolve: async () => null}, async () => { assert.fail('lookup must not run'); });
  assert.equal(await deny('token','read','resource'), null);
  const error = async () => { throw new Error('synthetic failure'); };
  assert.equal(await createSessionAuthorization(valid,error)('token','read','resource'),null);
  assert.equal(await createSessionAuthorization({resolve:error},async()=>true)('token','read','resource'),null);
  const allow = createSessionAuthorization(valid,async()=>true);
  for (const invalid of ['', ' ', null, 1, {}]) {
    assert.equal(await allow('token',invalid,'resource'),null);
    assert.equal(await allow('token','read',invalid),null);
  }
  assert.throws(()=>createSessionAuthorization({},async()=>true),TypeError);
});
