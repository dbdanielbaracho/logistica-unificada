import test from 'node:test';
import assert from 'node:assert/strict';
import { measure } from '../scripts/measure-acceptance.mjs';

const expected = Array.from({length:107}, (_,i)=>'synthetic-'+i);
const rows = () => expected.map(id=>({id,status:'pending'}));
const evidence = Object.fromEntries(['source','implementation','positiveTest','negativeTest','boundaryTest','ci','deployment','approval'].map(k=>[k,'synthetic evidence']));
test('acceptance rejects inherited evidence rather than counting it as recorded',()=>{
  const input=rows();
  input[0]=Object.assign(Object.create(evidence),{id:expected[0],status:'accepted'});
  assert.equal(measure(expected,input),null);
});
test('acceptance rejects whitespace aliases in canonical identifiers',()=>{
  const ids=[...expected]; ids[1]=' '+ids[0]+' ';
  assert.equal(measure(ids,ids.map(id=>({id,status:'pending'}))),null);
});
test('own evidence counts exactly one accepted action',()=>{
  const input=rows();
  input[0]={...input[0],...evidence,status:'accepted'};
  assert.deepEqual(measure(expected,input),{completed:100/107,remaining:100-100/107});
});
