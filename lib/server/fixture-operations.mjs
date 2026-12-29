// Mestre v19 E19: isolated read-only company operations, no commercial execution.
const isFixture = id => typeof id === 'string' && id.length <= 128 && /^fixture-[a-z0-9-]+$/.test(id);

export function createFixtureOperationsRepository(pool) {
  if (typeof pool?.connect !== 'function') throw TypeError('Invalid fixture pool');
  return {
    async list(actor) {
      if(!isFixture(actor)) throw Error('forbidden');
      const db=await pool.connect();
      let discard;
      try {
        await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
        const auth=await db.query("SELECT account_id FROM auth_account_roles WHERE account_id=$1 AND role='empresa'",[actor]);
        if(auth.rowCount!==1) throw Error('forbidden');
        const freights=await db.query(
          'SELECT p.id,p.origin,p.destination,p.vehicle,p.body,count(t.id)::int AS proposals FROM fixture_freight_publications p LEFT JOIN fixture_freight_threads t ON t.freight_id=p.id WHERE p.owner_id=$1 AND p.synthetic IS TRUE GROUP BY p.id ORDER BY p.id',[actor]);
        const contracts=await db.query(
          'SELECT kind,id,selected_id AS professional FROM fixture_professional_offers WHERE owner_id=$1 AND selected_id IS NOT NULL ORDER BY kind,id',[actor]);
        await db.query('COMMIT');
        return {freights:freights.rows,contracts:contracts.rows};
      } catch(e) {
        try {await db.query('ROLLBACK');} catch(failure) {discard=failure;}
        throw e;
      } finally {db.release(discard);}
    }
  };
}
const reply=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'no-store, max-age=0','X-Content-Type-Options':'nosniff'}});
export function createFixtureOperationsHandler(resolveCookie,repository) {
  return async request=>{
    const url=new URL(request.url);
    if(url.hostname!=='localhost'||!['http:','https:'].includes(url.protocol))return reply(403,{error:'acesso_negado'});
    if(request.method!=='GET'||url.search)return reply(400,{error:'entrada_invalida'});
    try {
      const session=await resolveCookie(request.headers.get('cookie'));
      if(!isFixture(session?.userId))return reply(401,{error:'sessao_invalida'});
      const result=await repository.list(session.userId);
      return reply(200,{simulacao:true,...result});
    }catch(e) {
      return e?.message==='forbidden'?reply(403,{error:'acesso_negado'}):reply(503,{error:'indisponivel'});
    }
  };
}
