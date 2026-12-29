// Mestre v19 E05/C04. No real messaging, acceptance, trip creation or financial side effects.
import { randomUUID } from 'node:crypto';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const validId = value => typeof value === 'string' && uuid.test(value);
const prefix = 'TEST-publicacoesFrete-novo-';
const validFreight = id => typeof id === 'string' && id.startsWith(prefix) && validId(id.slice(prefix.length));
const fixture = id => typeof id === 'string' && /^fixture-[a-z0-9-]+$/.test(id);
const fields = ['id','freightId','threadId','priceCents','conditions'];

export function parseNegotiation(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data) ||
      Object.keys(data).some(k=>!fields.includes(k))) return null;
  const {id,freightId,threadId,priceCents,conditions} = data;
  if (!validId(id) || !validFreight(freightId) || !(threadId === null || validId(threadId))) return null;
  if (priceCents !== null && !(Number.isInteger(priceCents) && priceCents > 0 && priceCents <= 2147483647)) return null;
  if (typeof conditions !== 'string' || conditions.length > 500 || /[\x00-\x1f\x7f]/.test(conditions)) return null;
  if (priceCents === null && !conditions.trim()) return null;
  return {id,freightId,threadId,priceCents,conditions:conditions.trim()};
}

const columns = 'id,thread_id AS "threadId",author,price_cents AS "priceCents",conditions,created_at AS "createdAt"';
export function createNegotiationRepository(pool) {
  async function run(actor,freightId,work) {
    if (!fixture(actor)) throw Error('forbidden');
    if (!validFreight(freightId)) throw Error('invalid');
    const db = await pool.connect();
    let discard;
    try {
      await db.query('BEGIN');
      const roles = await db.query("SELECT role FROM auth_account_roles WHERE account_id=$1 AND role IN ('empresa','caminhoneiro') FOR SHARE",[actor]);
      if (!roles.rows.length) throw Error('forbidden');
      const freight = await db.query('SELECT owner_id FROM fixture_freight_publications WHERE id=$1 AND synthetic IS TRUE FOR SHARE',[freightId]);
      const owner = freight.rows[0]?.owner_id;
      if (!fixture(owner)) throw Error('missing');
      // A multi-role account can never submit a proposal to itself.
      const author = owner === actor ? 'empresa' : 'caminhoneiro';
      if (!roles.rows.some(r=>r.role===author)) throw Error('forbidden');
      const result = await work(db,author);
      await db.query('COMMIT');
      return result;
    } catch (error) {
      try { await db.query('ROLLBACK'); } catch (failure) { discard=failure; }
      throw error;
    } finally { db.release(discard); }
  }
  return {
    list(actor,freightId) {
      return run(actor,freightId,async (db,author)=>{
        const result = await db.query('SELECT '+columns+' FROM fixture_freight_messages WHERE thread_id IN '+
          '(SELECT id FROM fixture_freight_threads WHERE freight_id=$1 AND ($2::boolean OR driver_id=$3)) ORDER BY created_at,id',
          [freightId,author==='empresa',actor]);
        return result.rows.map(row=>({...row,freightId}));
      });
    },
    async send(actor,input) {
      const data = parseNegotiation(input);
      if (!data) throw Error('invalid');
      const {id,freightId,priceCents,conditions} = data;
      return run(actor,freightId,async (db,author)=>{
        let threadId = data.threadId;
        if (threadId === null) {
          if (author !== 'caminhoneiro') throw Error('forbidden');
          await db.query('INSERT INTO fixture_freight_threads(id,freight_id,driver_id) VALUES($1,$2,$3) ON CONFLICT(freight_id,driver_id) DO NOTHING',
            [randomUUID(),freightId,actor]);
        }
        const threads = await db.query('SELECT id FROM fixture_freight_threads WHERE freight_id=$1 AND ($2::boolean OR driver_id=$3) AND ($4::uuid IS NULL OR id=$4) FOR SHARE',
          [freightId,author==='empresa',actor,threadId]);
        if (threads.rows.length !== 1) throw Error('missing');
        threadId = threads.rows[0].id;
        const sent = await db.query('INSERT INTO fixture_freight_messages(id,thread_id,author,price_cents,conditions) VALUES($1,$2,$3,$4,$5) ON CONFLICT(id) DO NOTHING RETURNING '+columns,
          [id,threadId,author,priceCents,conditions]);
        if (sent.rows.length) return {created:true,message:{...sent.rows[0],freightId}};
        const repeated = await db.query('SELECT '+columns+' FROM fixture_freight_messages WHERE id=$1 AND thread_id=$2 AND author=$3 AND price_cents IS NOT DISTINCT FROM $4 AND conditions=$5',
          [id,threadId,author,priceCents,conditions]);
        if (!repeated.rows.length) throw Error('conflict');
        return {created:false,message:{...repeated.rows[0],freightId}};
      });
    }
  };
}

const reply = (status,body)=>Response.json(body,{status,headers:{'Cache-Control':'no-store, max-age=0','X-Content-Type-Options':'nosniff'}});
async function readInput(request) {
  if (!request.body || request.headers.get('content-type')?.split(';')[0].trim()!=='application/json') return null;
  const reader=request.body.getReader();
  const parts=[];
  let size=0;
  try {
    for (;;) {
      const {done,value}=await reader.read();
      if (done) break;
      size+=value.byteLength;
      if (size>4096) { await reader.cancel(); return null; }
      parts.push(Buffer.from(value));
    }
    return parseNegotiation(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(parts))));
  } catch { return null; } finally { reader.releaseLock(); }
}

export function createNegotiationHandler(resolveCookie,repository) {
  return async request=>{
    const url=new URL(request.url);
    const post=request.method==='POST';
    if (url.hostname!=='localhost'||!['http:','https:'].includes(url.protocol)||
        (post && request.headers.get('origin')!==url.origin)) return reply(403,{error:'acesso_negado'});
    try {
      const session=await resolveCookie(request.headers.get('cookie'));
      const actor=session?.userId;
      if (!fixture(actor)) return reply(401,{error:'sessao_invalida'});
      if (request.method==='GET') {
        const id=url.searchParams.get('freightId');
        if ([...url.searchParams].length!==1 || !validFreight(id)) throw Error('invalid');
        return reply(200,{simulacao:true,messages:await repository.list(actor,id)});
      }
      if (!post || url.search) throw Error('invalid');
      const input=await readInput(request);
      if (!input) throw Error('invalid');
      const {created,message}=await repository.send(actor,input);
      return reply(created?201:200,{simulacao:true,message});
    } catch (error) {
      if (error?.message==='forbidden') return reply(403,{error:'acesso_negado'});
      if (error?.message==='invalid') return reply(400,{error:'entrada_invalida'});
      if (error?.message==='missing') return reply(404,{error:'indisponivel'});
      if (error?.message==='conflict') return reply(409,{error:'conflito'});
      return reply(503,{error:'indisponivel'});
    }
  };
}
