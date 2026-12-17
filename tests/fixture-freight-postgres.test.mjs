import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { createFixtureFreightRepository,createFixtureFreightSearch } from '../lib/server/fixture-freight-search.mjs';
import { seedFreightFixtures, publications } from './fixtures/freight-search-records.mjs';
import { fixtures } from './fixtures/synthetic-scenarios.mjs';

test('C02/C03 PostgreSQL: 30 publication fixtures and 30 existing search scenarios', {skip:process.env.FREIGHT_TEST_POSTGRES!=='1'},async()=>{
  const {default:pg}=await import('pg');
  const config={host:'127.0.0.1',port:5432,database:'session_test',user:'session_test',password:'session_test',connectionTimeoutMillis:5000};
  const first=new pg.Client(config), second=new pg.Client(config);
  const schema='fixture_freight_'+randomUUID().replaceAll('-','');
  await first.connect();
  try{
    await first.query('CREATE SCHEMA '+schema);
    await first.query('SET search_path TO '+schema);
    await first.query(await readFile(new URL('../db/migrations/003_fixture_freight_search.sql',import.meta.url),'utf8'));
    await seedFreightFixtures(first);
    await second.connect();
    await second.query('SET search_path TO '+schema);
    const service=createFixtureFreightSearch(createFixtureFreightRepository(second));
    for(const p of publications) assert.deepEqual(await service.detail(p.id),{...p,simulacao:true});
    for(const scenario of fixtures().pesquisasFrete){
      if(scenario.scenario==='negativo')await assert.rejects(service.search(scenario.input));
      else assert.ok((await service.search(scenario.input)).length>0);
    }
    await assert.rejects(first.query("UPDATE fixture_freight_publications SET synthetic=false"),/check constraint/i);
    assert.equal((await second.query('SELECT count(*) FROM fixture_freight_publications')).rows[0].count,'30');
  }finally{await second.end();await first.end();}
});
