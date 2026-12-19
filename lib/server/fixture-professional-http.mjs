// Isolated localhost fixture HTTP contract; no commercial operations.
const kinds = new Set(['driver','helper']);
const actions = new Set(['publish','apply','select']);
const fixtureId = value => typeof value === 'string' && value.length <= 128 &&
  value.startsWith('fixture-') && value.length > 8 && !/[^a-z0-9-]/.test(value);
const headers = {'Cache-Control':'no-store, max-age=0','X-Content-Type-Options':'nosniff'};
const reply = (status,body) => Response.json(body,{status,headers});
const invalid = () => reply(400,{error:'entrada_invalida'});
const denied = () => reply(403,{error:'acesso_negado'});
function local(request, mutation) {
  const url = new URL(request.url);
  return url.hostname === 'localhost' && ['http:','https:'].includes(url.protocol) &&
    (!mutation || request.headers.get('origin') === url.origin);
}
async function readBody(request) {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json' || !request.body) return null;
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > 2048) { await reader.cancel(); return null; }
      chunks.push(Buffer.from(value));
    }
    const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!data || typeof data !== 'object' || Array.isArray(data) ||
      Object.keys(data).some(key => !['action','type','id','professional'].includes(key)) ||
      !actions.has(data.action) || !kinds.has(data.type) || !fixtureId(data.id)) return null;
    if (data.action === 'select' ? !fixtureId(data.professional) : Object.hasOwn(data,'professional')) return null;
    return data;
  } catch { return null; }
  finally { reader.releaseLock(); }
}
function errorReply(error) {
  switch (error?.message) {
    case 'forbidden-session': return reply(401,{error:'sessao_invalida'});
    case 'forbidden': return denied();
    case 'duplicate': return reply(409,{error:'duplicado'});
    case 'unavailable': return reply(409,{error:'nao_disponivel'});
    case 'invalid-kind': case 'invalid-action': case 'invalid-id': return invalid();
    default: return reply(503,{error:'indisponivel'});
  }
}
export function createFixtureProfessionalHandlers(execute) {
  return {
    async GET(request) {
      if (!local(request,false)) return denied();
      const params = new URL(request.url).searchParams;
      if (params.size !== 2 || params.getAll('type').length !== 1 || params.getAll('role').length !== 1) return invalid();
      const type=params.get('type'), role=params.get('role');
      if (!kinds.has(type) || !['company',type].includes(role)) return invalid();
      try {
        const offers=await execute(request.headers.get('cookie'),{action:'list',type,role});
        return reply(200,{simulacao:true,offers});
      } catch (error) { return errorReply(error); }
    },
    async POST(request) {
      if (!local(request,true)) return denied();
      if (new URL(request.url).searchParams.size) return invalid();
      const data=await readBody(request);
      if (!data) return invalid();
      try {
        const result=await execute(request.headers.get('cookie'),data);
        return reply(data.action==='publish'?201:200,{simulacao:true,result});
      } catch (error) { return errorReply(error); }
    }
  };
}
