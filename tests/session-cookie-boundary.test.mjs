import test from 'node:test';
import assert from 'node:assert/strict';
import { readSessionCookie, sessionCookie, clearSessionCookie } from '../lib/server/session-cookie-boundary.mjs';

test('30 deterministic synthetic tokens round trip and reject ambiguous cookies', () => {
  for (let i = 0; i < 30; i++) {
    const token = Buffer.alloc(32, i).toString('base64url');
    const cookie = sessionCookie(token, 60);
    assert.equal(cookie, '__Host-session=' + token + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=60');
    const pair = cookie.split(';')[0];
    assert.equal(readSessionCookie('other=x; ' + pair), token);
    assert.equal(readSessionCookie(pair + '; ' + pair), null);
    assert.equal(readSessionCookie(pair + '; __Host-session=invalid'), null);
    assert.equal(readSessionCookie(pair + '\r\nX: y'), null);
  }
});
test('invalid input and boundary sizes fail closed', () => {
  const token = Buffer.alloc(32).toString('base64url');
  const pair = '__Host-session=' + token;
  for (const value of [null, {}, '', '__Host-session=invalid', '__Host-session ='+token, pair+'; x='+ 'a'.repeat(8192)]) assert.equal(readSessionCookie(value), null);
  for (const age of [0, -1, 1.5, Infinity, '60']) assert.throws(() => sessionCookie(token, age), TypeError);
  assert.throws(() => sessionCookie('invalid', 60), TypeError);
  assert.equal(clearSessionCookie(), '__Host-session=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0');
});
