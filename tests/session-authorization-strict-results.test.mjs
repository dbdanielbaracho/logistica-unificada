import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionAuthorization } from '../lib/server/session-authorization.mjs';

test('only literal true grants access across 30 deterministic synthetic identities', async () => {
  const denied = [false, null, undefined, 0, 1, 'true', {}, [], new Boolean(true)];
  for (let i = 0; i < 30; i++) {
    const userId = 'synthetic-auth-' + i;
    const sessions = { resolve: async () => ({ userId }) };
    for (const value of denied) {
      const authorize = createSessionAuthorization(sessions, async () => value);
      assert.equal(await authorize('synthetic-token', 'test:read', 'synthetic-resource'), null);
    }
    const authorize = createSessionAuthorization(sessions, async (...args) => {
      assert.deepEqual(args, [userId, 'test:read', 'synthetic-resource']);
      return true;
    });
    assert.deepEqual(await authorize('synthetic-token', 'test:read', 'synthetic-resource'), { userId });
  }
});
test('invalid inputs never invoke persistence; dependency rejection fails closed', async () => {
  let calls = 0;
  const authorize = createSessionAuthorization({ resolve: async () => { calls++; throw new Error('synthetic'); } }, async () => { throw new Error('unexpected'); });
  for (const value of ['', ' ', null, 1, {}]) {
    assert.equal(await authorize('token', value, 'resource'), null);
    assert.equal(await authorize('token', 'read', value), null);
  }
  assert.equal(calls, 0);
  assert.equal(await authorize('token', 'read', 'resource'), null);
  assert.equal(calls, 1);
});
