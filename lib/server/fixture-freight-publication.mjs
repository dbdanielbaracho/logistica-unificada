// Fixture-only E02/E03/E04. No commercial terms or real operation.
import { fixtureOrigins, fixtureDestinations, vehicles, bodies, loads } from './fixture-freight-search.mjs';
import { readSessionCookie } from './session-cookie-boundary.mjs';
const newId = /^TEST-publicacoesFrete-novo-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const keys = ['id','origin','destination','vehicle','body','loadType','weightVolume','pickupDate','conditions'];
const optionalText = (v, max) => v == null || v === '' ? null :
  typeof v === 'string' && v.length <= max && !/[\x00-\x1f\x7f]/.test(v) ? v.trim() || null : undefined;
export function parseFixturePublication(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(k=>!keys.includes(k))) return null;
  const {id,origin,destination,vehicle,body,loadType} = value;
  if (typeof id !== 'string' || !newId.test(id) || !fixtureOrigins.includes(origin) ||
      !fixtureDestinations.includes(destination) || !vehicles.includes(vehicle) ||
      !bodies.includes(body) || !loads.includes(loadType)) return null;
  const weightVolume=optionalText(value.weightVolume,120), conditions=optionalText(value.conditions,500);
  const pickupDate=value.pickupDate == null || value.pickupDate === '' ? null : value.pickupDate;
  if (weightVolume === undefined || conditions === undefined) return null;
  if (pickupDate !== null) {
    if (typeof pickupDate !== 'string' || !/^[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}$/.test(pickupDate)) return null;
    const date=new Date(pickupDate+'T00:00:00Z');
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0,10)!==pickupDate) return null;
  }
  return {id,origin,destination,vehicle,body,loadType,weightVolume,pickupDate,conditions};
}
const fields='id,origin,destination,vehicle,body,load_type AS "loadType",weight_volume AS "weightVolume",pickup_date::text AS "pickupDate",conditions';
export function createFixturePublicationRepository(pool) {
  async function run(owner, work) {
    if (typeof owner !== 'string' || !/^fixture-[a-z0-9-]+$/.test(owner)) throw new Error('forbidden');
    const c=await pool.connect();
    let discard;
    try {
      await c.query('BEGIN');
      const auth=await c.query("SELECT account_id FROM auth_account_roles WHERE account_id=$1 AND role='empresa' FOR KEY SHARE",[owner]);
      if(auth.rowCount!==1)throw new Error('forbidden');
      const result=await work(c);
      await c.query('COMMIT');
      return result;
    } catch(e) {
      try { await c.query('ROLLBACK'); } catch(failure) { discard=failure; }
      throw e;
    } finally { c.release(discard); }
  }
  return {
    list: owner=>run(owner,async c=>(await c.query('SELECT '+fields+' FROM fixture_freight_publications WHERE owner_id=$1 AND synthetic IS TRUE ORDER BY id',[owner])).rows),
    publish: (owner,input)=>run(owner,async c=>{
      const p=parseFixturePublication(input);
      if(!p)throw new Error('invalid');
      const result=await c.query('INSERT INTO fixture_freight_publications(id,owner_id,origin,destination,vehicle,body,load_type,weight_volume,pickup_date,conditions) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT(id) DO NOTHING RETURNING '+fields,
        [p.id,owner,p.origin,p.destination,p.vehicle,p.body,p.loadType,p.weightVolume,p.pickupDate,p.conditions]);
      if(result.rowCount!==1)throw new Error('duplicate');
      return result.rows[0];
    })
  };
}
const reply=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'no-store, max-age=0','X-Content-Type-Options':'nosniff'}});
async function readBody(request) {
  if(request.headers.get('content-type')?.split(';')[0].trim()!=='application/json'||!request.body)return null;
  const reader=request.body.getReader();const chunks=[];let size=0;
  try {
    for(;;) {
      const {done,value}=await reader.read();if(done)break;
      size+=value.byteLength;if(size>4096){await reader.cancel();return null;}
      chunks.push(Buffer.from(value));
    }
    return parseFixturePublication(JSON.parse(Buffer.concat(chunks).toString('utf8')));
  } catch{return null;} finally{reader.releaseLock();}
}
export function createFixturePublicationHandler(sessions,repository) {
  return async request=>{
    const url=new URL(request.url);
    if(url.hostname!=='localhost'||!['http:','https:'].includes(url.protocol)||
       (request.method==='POST'&&request.headers.get('origin')!==url.origin))return reply(403,{error:'acesso_negado'});
    if(url.search||!['GET','POST'].includes(request.method))return reply(400,{error:'entrada_invalida'});
    try {
      const session=await sessions.resolve(readSessionCookie(request.headers.get('cookie')));
      if(!session||typeof session.userId!=='string'||!/^fixture-[a-z0-9-]+$/.test(session.userId))return reply(401,{error:'sessao_invalida'});
      if(request.method==='GET')return reply(200,{simulacao:true,fretes:await repository.list(session.userId)});
      const data=await readBody(request);
      if(!data)return reply(400,{error:'entrada_invalida'});
      return reply(201,{simulacao:true,frete:await repository.publish(session.userId,data)});
    }catch(e){
      if(e?.message==='forbidden')return reply(403,{error:'acesso_negado'});
      if(e?.message==='duplicate')return reply(409,{error:'duplicado'});
      if(e?.message==='invalid')return reply(400,{error:'entrada_invalida'});
      return reply(503,{error:'indisponivel'});
    }
  };
}
