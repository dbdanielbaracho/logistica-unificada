import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptanceMetrics } from '../lib/acceptance-metrics.mjs';
const accepted = id => ({id,status:'accepted',requirement:'Mestre synthetic',commit:'synthetic-commit',testRun:'synthetic-test',deployment:'synthetic-deploy'});
test('complete synthetic inventory: 30 deterministic cases',()=>{
 for(let n=1;n<=30;n++){
 const ids=Array.from({length:30},(_,i)=>'synthetic-'+i);
 const rows=ids.map((id,i)=>i<n?accepted(id):{id,status:'pending'});
 const result=acceptanceMetrics(rows,ids);
 assert.equal(result.accepted,n);
 assert.equal(Math.round((result.completed+result.remaining)*100),10000);
 }
});
test('reject incomplete, duplicate, sparse and unsupported evidence',()=>{
 const ids=['a','b'];
 assert.equal(acceptanceMetrics([accepted('a')],ids),null);
 assert.equal(acceptanceMetrics([accepted('a'),accepted('a')],ids),null);
 assert.equal(acceptanceMetrics(Array(2),ids),null);
 assert.equal(acceptanceMetrics([accepted('a'),{id:'b',status:'accepted'}],ids),null);
 assert.equal(acceptanceMetrics([accepted('a')],['a','a']),null);
 assert.equal(acceptanceMetrics([],[]),null);
 assert.equal(acceptanceMetrics([accepted('a'),{id:'b',status:'unknown'}],ids),null);
});
test('zero and full acceptance boundaries',()=>{
 assert.deepEqual(acceptanceMetrics([{id:'a',status:'blocked'}],['a']),{total:1,accepted:0,completed:0,remaining:100});
 assert.equal(acceptanceMetrics([accepted('a')],['a']).completed,100);
});
