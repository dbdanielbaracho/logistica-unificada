import test from 'node:test';
import assert from 'node:assert/strict';
import { fixtures } from './fixtures/synthetic-scenarios.mjs';
import { places, publications } from './fixtures/freight-search-records.mjs';
import { createFixtureFreightSearch, distanceKm } from '../lib/server/fixture-freight-search.mjs';

const search=createFixtureFreightSearch({
  location:async label=>places.find(p=>p.label===label),
  publications:async()=>publications.map(p=>({...p,...places.find(l=>l.label===p.origin)})).map(({label,...p})=>p),
  detail:async id=>publications.find(p=>p.id===id)
});
test('30 existing deterministic search scenarios exercise search, not only envelope integrity',async()=>{
  let valid=0, rejected=0;
  for(const sample of fixtures().pesquisasFrete){
    if(sample.scenario==='negativo'){
      await assert.rejects(search.search(sample.input));rejected++;continue;
    }
    const rows=await search.search(sample.input);
    assert.ok(rows.length>0,sample.id);
    assert.ok(rows.every(r=>r.simulacao&&r.distanceKm<=sample.input.raio&&
      (!sample.input.destino||r.destination===sample.input.destino)));
    assert.ok(rows.every(r=>!('latitude' in r)&&!('longitude' in r)));
    valid++;
  }
  assert.equal(valid,20);assert.equal(rejected,10);
});
test('all 30 existing publication IDs have real searchable fixture detail; filters combine',async()=>{
  assert.equal(new Set(publications.map(p=>p.id)).size,30);
  for(const p of publications){
    const detail=await search.detail(p.id);
    assert.deepEqual(detail,{...p,simulacao:true});
    const results=await search.search({origem:p.origin,destino:p.destination,vehicle:p.vehicle,body:p.body,loadType:p.loadType});
    assert.ok(results.some(r=>r.id===p.id));
    assert.ok(results.every(r=>r.origin===p.origin&&r.destination===p.destination&&r.vehicle===p.vehicle&&r.body===p.body&&r.loadType===p.loadType));
  }
  assert.equal(await search.detail('real-publication'),null);
  for(const input of [{origem:'Origem fictícia',raio:'50'},{origem:'Origem fictícia',vehicle:'invalid'},{origem:'Origem fictícia',destino:'invalid'}])
    await assert.rejects(search.search(input));
});
test('radius boundaries: distances increase and output sorts closest first',async()=>{
  assert.equal(distanceKm(places[0],places[0]),0);
  const counts=[];
  for(const raio of [50,100,200]){
    const rows=await search.search({origem:'Origem fictícia',raio});
    assert.ok(rows.every((r,i)=>i===0||rows[i-1].distanceKm<=r.distanceKm));
    counts.push(rows.length);
  }
  assert.ok(counts[0]<counts[1]&&counts[1]<counts[2]);
});
