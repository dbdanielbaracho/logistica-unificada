import test from 'node:test';
import assert from 'node:assert/strict';
import { measure } from '../scripts/measure-acceptance.mjs';

// Synthetic technical IDs only; not a substitute for the Master inventory.
const ids = Array.from({length:107}, (_,i)=>'fixture-'+i);
const evidence = Object.fromEntries(['source','implementation','positiveTest','negativeTest','boundaryTest','ci','deployment','approval'].map(k=>[k,'synthetic-'+k]));
const rows = n => ids.map((id,i)=>i<n?{id,status:'accepted',...evidence}:{id,status:'pending'});
test('acceptance arithmetic at every possible completion count',()=>{
  for(let n=0;n<=107;n++){
    const result=measure(ids,rows(n));
    assert.ok(result);
    assert.equal(result.completed,100*n/107);
    assert.equal(result.remaining,100-result.completed);
    assert.equal(result.completed+result.remaining,100);
  }
});
test('each required evidence field rejects blank values',()=>{
  for(const key of Object.keys(evidence)){
    const data=rows(1); data[0][key]=' ';
    assert.equal(measure(ids,data),null,key);
  }
});
test('blocked rows do not count as accepted',()=>{
  const data=rows(0); data[0].status='blocked';
  assert.deepEqual(measure(ids,data),{completed:0,remaining:100});
});
