import test from 'node:test';
import assert from 'node:assert/strict';
import { measureAcceptance } from '../lib/acceptance-metric.mjs';
const rows = Array.from({length:30}, (_, i) => ({id:'synthetic-'+i,source:'synthetic fixture',status:'pending'}));
const unknown = {completed:null,remaining:null};
test('incomplete inventory and duplicate IDs are not measurable', () => {
  assert.deepEqual(measureAcceptance(rows,107),unknown);
  assert.deepEqual(measureAcceptance([...rows.slice(1),rows[1]],30),unknown);
});
test('accepted requires all evidence references', () => {
  for (const row of rows) assert.deepEqual(measureAcceptance([{...row,status:'accepted'}],1),unknown);
});
test('complete synthetic inventory yields complementary percentages', () => {
  for(let n=0;n<=30;n++){
    const input=rows.map((r,i)=>i<n?{...r,status:'accepted',commit:'fixture',test:'fixture',deployment:'fixture',acceptance:'fixture'}:r);
    const result=measureAcceptance(input,30);
    assert.equal(Math.round((result.completed+result.remaining)*100),10000);
    assert.equal(result.completed,Math.round(n/30*10000)/100);
  }
});

test('rounding never hides an outstanding or accepted requirement', () => {
  const n = 20001;
  const pending = Array.from({length:n}, (_,i)=>({id:`synthetic-large-${i}`,source:'fixture',status:'pending'}));
  const accept = r => ({...r,status:'accepted',commit:'fixture',test:'fixture',deployment:'fixture',acceptance:'fixture'});
  assert.deepEqual(measureAcceptance([accept(pending[0]),...pending.slice(1)],n),{completed:0.01,remaining:99.99});
  assert.deepEqual(measureAcceptance([...pending.slice(0,-1).map(accept),pending[n-1]],n),{completed:99.99,remaining:0.01});
  assert.deepEqual(measureAcceptance(pending.map(accept),n),{completed:100,remaining:0});
});
