import test from 'node:test';
import assert from 'node:assert/strict';
import { measureAcceptance } from '../lib/acceptance-metric.mjs';
const unknown = { completed: null, remaining: null };
const row = { id: 'synthetic-1', source: 'synthetic-source', status: 'accepted', commit: 'synthetic-commit', test: 'synthetic-test', deployment: 'synthetic-deployment', acceptance: 'synthetic-acceptance' };
test('each missing or blank evidence field prevents reporting acceptance', () => {
  for (const key of ['commit', 'test', 'deployment', 'acceptance']) {
    for (const value of [undefined, null, '', '  ', 1]) {
      assert.deepEqual(measureAcceptance([{ ...row, [key]: value }], 1), unknown);
    }
  }
});
test('duplicate normalized IDs and incomplete inventories are not measurable', () => {
  assert.deepEqual(measureAcceptance([row, { ...row, id: ' synthetic-1 ' }], 2), unknown);
  assert.deepEqual(measureAcceptance([row], 2), unknown);
});
test('pending requirements remain in denominator', () => {
  assert.deepEqual(measureAcceptance([row, { id: 'synthetic-2', source: 'synthetic-source', status: 'pending' }], 2), { completed: 50, remaining: 50 });
});
