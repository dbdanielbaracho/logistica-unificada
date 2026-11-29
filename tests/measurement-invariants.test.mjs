import { test } from 'node:test';
import assert from 'node:assert/strict';

// Technical measurement only. No commercial action IDs are generated.
function measure(expected, rows) {
  if (!Array.isArray(expected) || expected.length !== 107 || new Set(expected).size !== 107 ||
      expected.some(id => typeof id !== 'string' || !id.trim()) || !Array.isArray(rows) || rows.length !== expected.length) return null;
  const ids = new Set(expected);
  for (const row of rows) {
    if (!row || !ids.delete(row.id) || !['accepted','pending','blocked'].includes(row.status)) return null;
    if (row.status === 'accepted' && !['source','implementation','positiveTest','negativeTest','boundaryTest','ci','deployment','approval'].every(k => typeof row[k] === 'string' && row[k].trim())) return null;
  }
  if (ids.size) return null;
  const completed = 100 * rows.filter(r => r.status === 'accepted').length / expected.length;
  return { completed, remaining: 100 - completed };
}
const ids = Array.from({length:107}, (_,i)=>'synthetic-'+i);
const pending = () => ids.map(id=>({id,status:'pending'}));
const accepted = id => ({id,status:'accepted',source:'fixture',implementation:'fixture',positiveTest:'fixture',negativeTest:'fixture',boundaryTest:'fixture',ci:'fixture',deployment:'fixture',approval:'fixture'});
test('complete synthetic inventory with no acceptance is zero',()=>assert.deepEqual(measure(ids,pending()),{completed:0,remaining:100}));
test('blocked rows remain in denominator',()=>{const rows=pending(); rows[0]=accepted(ids[0]); rows[1].status='blocked'; const result=measure(ids,rows); assert.equal(result.completed,100/107); assert.equal(result.completed+result.remaining,100);});
test('missing or duplicate IDs prevent measurement',()=>{assert.equal(measure(ids,pending().slice(1)),null); const rows=pending(); rows[1]=rows[0]; assert.equal(measure(ids,rows),null);});
test('acceptance without evidence prevents measurement',()=>{const rows=pending(); rows[0]=accepted(ids[0]); delete rows[0].ci; assert.equal(measure(ids,rows),null);});
test('fully accepted synthetic inventory reaches 100',()=>assert.deepEqual(measure(ids,ids.map(accepted)),{completed:100,remaining:0}));
