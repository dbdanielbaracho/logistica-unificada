import { readSessionCookie } from './session-cookie-boundary.mjs';
import { createFixtureFreightSearch } from './fixture-freight-search.mjs';

function reply(status,body) {
  return Response.json(body,{status,headers:{'Cache-Control':'no-store, max-age=0','X-Content-Type-Options':'nosniff'}});
}
const allowed = new Set(['origem','destino','raio','vehicle','body','loadType','id']);
export function createFixtureFreightHandler(sessions,accounts,repo) {
  const service=createFixtureFreightSearch(repo);
  return async function GET(request) {
    try {
      const session=await sessions.resolve(readSessionCookie(request.headers.get('cookie')));
      if(!session)return reply(401,{error:'sessao_invalida'});
      if(!(await accounts.listRoles(session.userId)).includes('caminhoneiro'))return reply(403,{error:'acesso_negado'});
      const params=new URL(request.url).searchParams;
      for(const key of params.keys()){
        if(!allowed.has(key)||params.getAll(key).length!==1)return reply(400,{error:'filtro_invalido'});
      }
      if(params.has('id')){
        if([...params.keys()].length!==1)return reply(400,{error:'filtro_invalido'});
        const result=await service.detail(params.get('id'));
        return result?reply(200,{simulacao:true,frete:result}):reply(404,{error:'frete_nao_encontrado'});
      }
      const raio=params.get('raio');
      if(raio!==null&&!['50','100','200'].includes(raio))return reply(400,{error:'filtro_invalido'});
      const input={origem:params.get('origem'),destino:params.get('destino'),
        raio:raio===null?null:Number(raio),vehicle:params.get('vehicle'),body:params.get('body'),loadType:params.get('loadType')};
      try{return reply(200,{simulacao:true,fretes:await service.search(input)});}
      catch(error){if(error instanceof TypeError||error instanceof RangeError)return reply(400,{error:'filtro_invalido'});throw error;}
    }catch{return reply(503,{error:'indisponivel'});}
  };
}
