import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionService } from '../lib/server/session-lifecycle.mjs';
import { createSessionToken } from '../lib/server/session-token.mjs';

test('30 synthetic persisted sessions fail closed for malformed records and boundaries', async () => {
  const { token, digest } = createSessionToken();
  const base = { digest, userId: 'fixture-user', createdAt: 100, expiresAt: 200, revokedAt: null };
  const cases = [
    {digest: 'wrong'}, {userId: ''}, {userId: ' '}, {userId: null}, {userId: 42},
    {createdAt: NaN}, {createdAt: Infinity}, {createdAt: 151}, {createdAt: '100'},
    {expiresAt: NaN}, {expiresAt: Infinity}, {expiresAt: 150}, {expiresAt: 149},
    {expiresAt: '200'}, {revokedAt: 0}, {revokedAt: 150}, {revokedAt: undefined},
    {revokedAt: false}, {revokedAt: '150'}, {digest: null},
    {createdAt: 150.5}, {expiresAt: 200.5}, {createdAt: Number.MAX_SAFE_INTEGER+1},
    {expiresAt: Number.MAX_SAFE_INTEGER+1}, {userId: {}}, {userId: []},
    {createdAt: null}, {expiresAt: null}, {digest: undefined}, {userId: undefined}
  ];
  assert.equal(cases.length, 30);
  let record = base;
  let time = 150;
  const service = createSessionService({findByDigest: async () => record}, {ttlMs: 100, clock: () => time});
  assert.deepEqual(await service.resolve(token), {userId: base.userId, expiresAt: 200});
  for (const patch of cases) {
    record = {...base, ...patch};
    assert.equal(await service.resolve(token), null);
  }
  record = base;
  time = 199;
  assert.ok(await service.resolve(token));
  time = 200;
  assert.equal(await service.resolve(token), null);
  time = 99;
  assert.equal(await service.resolve(token), null);
});
