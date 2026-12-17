import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { measureAcceptance } from '../lib/acceptance-metric.mjs';
const data=JSON.parse(await readFile(new URL('../docs/mestre-v19-inventory.json',import.meta.url),'utf8'));
test('Mestre v19 inventory preserves 17 journeys, 43 screens and 107 unique actions',()=>{
  assert.equal(data.source.textPages,60);
  assert.deepEqual(data.scope,{journeys:17,screens:43,actions:107});
  assert.equal(data.journeys.length,17);
  assert.deepEqual(data.journeys.map(j=>j.id),Array.from({length:17},(_,i)=>String(i+1).padStart(2,'0')));
  assert.equal(data.actions.length,107);
  const screens=new Set(data.actions.map(a=>a.screen));
  assert.equal(screens.size,43);
  assert.equal(new Set(data.actions.map(a=>a.id)).size,107);
  assert.equal(new Set(data.actions.map(a=>a.screen+'|'+a.action+'|'+a.destination)).size,107);
  for(const action of data.actions) assert.ok(screens.has(action.destination),action.id);
  const gaps=[];
  for(const journey of data.journeys){
    assert.deepEqual(journey.steps.map(s=>s.step),journey.steps.map((_,i)=>i+1));
    for(const step of journey.steps){
      assert.ok(screens.has(step.screen));
      if(step.action.includes('→')&&!data.actions.some(a=>a.screen===step.screen&&a.action+' → '+a.destination===step.action))
        gaps.push({journey:journey.id,step:step.step,screen:step.screen,action:step.action});
    }
  }
  assert.deepEqual(gaps,data.divergences.map(({journey,step,screen,action})=>({journey,step,screen,action})));
});
test('partial evidence never qualifies as acceptance; overall scope remains unmeasured',()=>{
  for(const row of data.actions) {
    if(row.status==='accepted')for(const key of ['commit','test','deployment','acceptance'])assert.ok(row[key]);
    if(row.partialEvidence)assert.equal(row.status,'pending');
  }
  const result=measureAcceptance(data.actions,107);
  assert.notEqual(result.completed,null,'inventory should pass structural validation');
  assert.equal(Math.round((result.completed+result.remaining)*100),10000);
  assert.equal(data.measurement.overall,null);
});
