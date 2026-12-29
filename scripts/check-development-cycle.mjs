// Local, deterministic anti-loop and progress check; no external writes.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const kinds = new Set(['code','test','merge','deployment','integration','resolved-blocker']);
const nonempty = v => typeof v === 'string' && v.trim().length > 0;
const date = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v;
export function auditDevelopment(ledger, inventory, today) {
  if (!date(today)) throw new TypeError('Data inválida');
  if (ledger?.version!==1 || !Array.isArray(ledger.cycles) || !Array.isArray(ledger.blockers) ||
      !Array.isArray(inventory?.actions) || inventory.actions.length===0) throw new TypeError('Registro ou inventário inválido');
  const alerts=[], fronts=new Map(), refs=new Set();
  for (const c of ledger.cycles) {
    if (![c?.front,c?.strategy,c?.attempt].every(nonempty)||!date(c.date)||c.date>today||!Array.isArray(c.evidence))
      throw new TypeError('Ciclo inválido');
    let fresh=false;
    for (const e of c.evidence) {
      if (!kinds.has(e?.kind)||!nonempty(e.ref)) throw new TypeError('Evidência inválida');
      const key=e.kind+':'+e.ref;
      if(!refs.has(key)){refs.add(key);fresh=true;}
    }
    const before=fronts.get(c.front);
    if(before && before.date>c.date) throw new TypeError('Ciclos fora de ordem');
    const stagnation=fresh?0:(before?.stagnation??0)+1;
    if(!fresh && before?.attempt===c.attempt)alerts.push({front:c.front,code:'PROCEDIMENTO_REPETIDO'});
    if(stagnation>=2 && (!before || before.strategy===c.strategy))
      alerts.push({front:c.front,code:'MUDAR_ESTRATEGIA',cycles:stagnation});
    fronts.set(c.front,{date:c.date,attempt:c.attempt,strategy:c.strategy,stagnation});
  }
  const blockerIds=new Set();
  for(const b of ledger.blockers){
    if(![b?.id,b?.front,b?.owner,b?.hypothesis,b?.attempt,b?.next].every(nonempty) ||
       !date(b.firstSeen)||!date(b.reviewBy)||b.firstSeen>b.reviewBy||b.firstSeen>today||
       !['open','resolved','external'].includes(b.status)||blockerIds.has(b.id))throw new TypeError('Bloqueio inválido');
    blockerIds.add(b.id);
    if(b.status==='resolved'&&!nonempty(b.resolution))throw new TypeError('Solução sem evidência');
    if(b.status!=='resolved'&&b.reviewBy<today)alerts.push({front:b.front,code:'PRAZO_VENCIDO',id:b.id,ageDays:(Date.parse(today)-Date.parse(b.firstSeen))/86400000});
  }
  const percent=(count,total)=>Number((count*100/total).toFixed(1));
  const progress=['G','E','C','M','H','Total'].map(profile=>{
    const rows=inventory.actions.filter(a=>profile==='Total'||a.screen.startsWith(profile));
    if(!rows.length)throw new TypeError('Perfil sem inventário: '+profile);
    const homologated=rows.filter(a=>a.status==='accepted').length;
    const partial=rows.filter(a=>a.status!=='accepted'&&a.partialEvidence).length;
    const total=rows.length, remaining=total-homologated, evidenced=homologated+partial;
    return {profile,total,homologated,partial,remaining,withoutEvidence:total-evidenced,
      homologatedPct:percent(homologated,total),remainingPct:percent(remaining,total),evidencedPct:percent(evidenced,total)};
  });
  return {alerts,progress,fronts:Object.fromEntries(fronts)};
}
function main(){
  const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const result=auditDevelopment(read('../docs/development-cycle.json'),read('../docs/mestre-v19-inventory.json'),today);
  console.log(JSON.stringify(result,null,2));
  if(result.alerts.length)process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main();
