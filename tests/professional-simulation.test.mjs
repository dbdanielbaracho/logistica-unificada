import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createProfessionalSimulation} from '../lib/professional-simulation.mjs';
const company={role:'company',id:'fixture-company'};
for(const type of ['driver','helper']) for(let i=0;i<30;i++) test(type+' synthetic scenario '+i,()=>{
 const s=createProfessionalSimulation(), id='fixture-offer-'+i, p={role:type,id:'fixture-person-'+i};
 const other={role:type==='driver'?'helper':'driver',id:p.id};
 assert.throws(()=>s.publish(p,type,id),/forbidden/);
 s.publish(company,type,id);
 assert.throws(()=>s.apply(other,type,id),/forbidden/);
 assert.throws(()=>s.select(company,type,id,p.id),/unavailable/);
 s.apply(p,type,id);
 assert.throws(()=>s.apply(p,type,id),/duplicate/);
 assert.throws(()=>s.select({...company,id:'fixture-other'},type,id,p.id),/forbidden/);
 assert.equal(s.select(company,type,id,p.id).simulation,true);
 assert.throws(()=>s.select(company,type,id,p.id),/unavailable/);
});
test('domains and instances isolated',()=>{
 const s=createProfessionalSimulation(), id='fixture-offer';
 s.publish(company,'driver',id);
 assert.throws(()=>s.apply({role:'helper',id:'fixture-helper'},'helper',id),/unavailable/);
 assert.throws(()=>s.publish(company,'freight',id),/invalid-kind/);
 assert.throws(()=>createProfessionalSimulation().apply({role:'driver',id:'fixture-driver'},'driver',id),/unavailable/);
});
