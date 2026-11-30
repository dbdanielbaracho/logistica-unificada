import { test } from 'node:test';
import assert from 'node:assert/strict';

// Technical measurement only. No commercial action IDs are generated.
import { measure } from '../scripts/measure-acceptance.mjs';
const ids = Array.from({length:107}, (_,i)=>'synthetic-'+i);
const pending = () => ids.map(id=>({id,status:'pending'}));
const accepted = id => ({id,status:'accepted',source:'fixture',implementation:'fixture',positiveTest:'fixture',negativeTest:'fixture',boundaryTest:'fixture',ci:'fixture',deployment:'fixture',approval:'fixture'});
test('complete synthetic inventory with no acceptance is zero',()=>assert.deepEqual(measure(ids,pending()),{completed:0,remaining:100}));
test('blocked rows remain in denominator',()=>{const rows=pending(); rows[0]=accepted(ids[0]); rows[1].status='blocked'; const result=measure(ids,rows); assert.equal(result.completed,100/107); assert.equal(result.completed+result.remaining,100);});
test('missing or duplicate IDs prevent measurement',()=>{assert.equal(measure(ids,pending().slice(1)),null); const rows=pending(); rows[1]=rows[0]; assert.equal(measure(ids,rows),null);});
test('acceptance without evidence prevents measurement',()=>{const rows=pending(); rows[0]=accepted(ids[0]); delete rows[0].ci; assert.equal(measure(ids,rows),null);});
test('fully accepted synthetic inventory reaches 100',()=>assert.deepEqual(measure(ids,ids.map(accepted)),{completed:100,remaining:0}));

test('sparse inventory cannot be accepted using undefined ID',()=>{const expected=ids.slice(); delete expected[0]; const rows=pending(); rows[0].id=undefined; assert.equal(measure(expected,rows),null);});
test('sparse rows and explicit undefined IDs are rejected',()=>{const rows=pending(); delete rows[0]; assert.equal(measure(ids,rows),null); rows[0]={id:undefined,status:'pending'}; assert.equal(measure(ids,rows),null);});
