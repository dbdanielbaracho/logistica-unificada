import test from 'node:test';
import assert from 'node:assert/strict';
import { createFixtureProfessionalPostgres } from '../lib/server/fixture-professional-postgres.mjs';

function fixture(replies) {
  const queries = [];
  let released = 0;
  const pool = { connect: async () => ({
    query: async (sql, parameters) => {
      queries.push({sql,parameters});
      if (/^(BEGIN|COMMIT|ROLLBACK)/.test(sql)) return {};
      const result = replies.shift();
      if (result instanceof Error) throw result;
      assert.ok(result, 'Unexpected SQL: ' + sql);
      return result;
    },
    release: () => released++
  }) };
  return {service:createFixtureProfessionalPostgres(pool),queries,released:()=>released};
}
const company = {role:'company',id:'fixture-company'};
for (const type of ['driver','helper']) {
  const professional = {role:type,id:'fixture-professional'};
  test(type + ' publish commits with bound parameters', async () => {
    const f = fixture([{rowCount:1},{rowCount:1}]);
    assert.deepEqual(await f.service.publish(company,type,'fixture-offer'),{id:'fixture-offer',type,simulation:true});
    assert.deepEqual(f.queries[2].parameters,[type,'fixture-offer',company.id]);
    assert.match(f.queries.at(-1).sql,/^COMMIT$/);
    assert.equal(f.released(),1);
  });
  test(type + ' apply locks offer before insert', async () => {
    const f = fixture([{rowCount:1},{rows:[{owner_id:company.id,selected_id:null}]},{rowCount:1}]);
    await f.service.apply(professional,type,'fixture-offer');
    assert.match(f.queries[2].sql,/FOR UPDATE$/);
    assert.deepEqual(f.queries[3].parameters,[type,'fixture-offer',professional.id]);
    assert.equal(f.queries.at(-1).sql,'COMMIT');
  });
  test(type + ' role removal aborts transaction', async () => {
    const f = fixture([{rowCount:0}]);
    await assert.rejects(f.service.publish(company,type,'fixture-offer'),/forbidden/);
    assert.equal(f.queries.at(-1).sql,'ROLLBACK');
    assert.equal(f.released(),1);
  });
  test(type + ' SQL failure rolls back and releases client', async () => {
    const f = fixture([{rowCount:1},new Error('database failure')]);
    await assert.rejects(f.service.publish(company,type,'fixture-offer'),/database failure/);
    assert.equal(f.queries.at(-1).sql,'ROLLBACK');
    assert.equal(f.released(),1);
  });
  test(type + ' foreign owner is forbidden before write', async () => {
    const f = fixture([{rowCount:1},{rows:[{owner_id:'fixture-other',selected_id:null}]}]);
    await assert.rejects(f.service.select(company,type,'fixture-offer',professional.id),/forbidden/);
    assert.equal(f.queries.at(-1).sql,'ROLLBACK');
    assert.equal(f.queries.length,4);
  });
  test(type + ' non-fixture identifiers never access SQL', async () => {
    const f = fixture([]);
    await assert.rejects(f.service.publish(company,type,"real'; --"),/invalid-id/);
    await assert.rejects(f.service.apply({...professional,id:'real-user'},type,'fixture-offer'),/forbidden/);
    assert.equal(f.queries.length,0);
  });
}
