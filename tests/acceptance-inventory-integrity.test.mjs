import test from 'node:test';
import assert from 'node:assert/strict';
import { measure } from '../scripts/measure-acceptance.mjs';

const ids = Array.from({length:107}, (_,i)=> 'synthetic-'+i);
const pending = () => ids.map(id=>({id,status:'pending'}));
const evidence = Object.fromEntries(['source','implementation','positiveTest','negativeTest','boundaryTest','ci','deployment','approval'].map(k=>[k,'synthetic evidence '+k]));

test('rejects substituted and duplicated action identifiers',()=>{
  for(let i=0;i<30;i++){
    const rows=pending();
    rows[i].id='foreign-'+i;
    assert.equal(measure(ids,rows),null);
    rows[i].id=ids[i+1];
    assert.equal(measure(ids,rows),null);
  }
});

test('rejects whitespace and non-string evidence for accepted actions',()=>{
  for(const key of Object.keys(evidence)){
    for(const invalid of ['', ' \t\n', null, 42, {}, false]){
      const rows=pending();
      rows[0]={id:ids[0],status:'accepted',...evidence,[key]:invalid};
      assert.equal(measure(ids,rows),null);
    }
  }
});

test('inventory order does not affect acceptance measurement',()=>{
  const rows=pending();
  for(let i=0;i<30;i++) rows[i]={id:ids[i],status:'accepted',...evidence};
  const result=measure(ids,rows);
  assert.deepEqual(result,{completed:100*30/107,remaining:100-100*30/107});
  assert.deepEqual(measure(ids,[...rows].reverse()),result);
});
