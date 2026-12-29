import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auditDevelopment} from '../scripts/check-development-cycle.mjs';
const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const inventory=read('../docs/mestre-v19-inventory.json');
const today='2026-12-29';
const c=(attempt,strategy='A',evidence=[])=>({date:today,front:'frete',attempt,strategy,evidence});
const e={kind:'test',ref:'PR-108/test-run'};
const record=(cycles,blockers=[])=>({version:1,cycles,blockers});
test('registro real e percentuais distinguem evidência parcial de aceite',()=>{
  const current=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const r=auditDevelopment(read('../docs/development-cycle.json'),inventory,current);
  assert.ok(Array.isArray(r.alerts));
  const total=r.progress.at(-1);
  assert.equal(total.total,107);
  assert.equal(total.homologated,total.total-total.remaining);
  assert.equal(total.withoutEvidence,total.total-total.homologated-total.partial);
  assert.equal(total.homologatedPct,Number((100*total.homologated/107).toFixed(1)));
});
test('duas rodadas sem nova evidência disparam mudança de método',()=>{
  const r=auditDevelopment(record([c('primeiro','A',[e]),c('segunda','A'),c('terceira','A',[e])]),inventory,today);
  assert.ok(r.alerts.some(a=>a.code==='MUDAR_ESTRATEGIA'));
});
test('método efetivamente alterado não dispara alerta de duas rodadas',()=>{
  const r=auditDevelopment(record([c('primeiro','A',[e]),c('segunda','A'),c('alternativa','B')]),inventory,today);
  assert.equal(r.alerts.length,0);
});
test('repetição de procedimento sem evidência nova é alertada',()=>{
  const r=auditDevelopment(record([c('comando','A',[e]),c('comando','A',[e])]),inventory,today);
  assert.equal(r.alerts[0].code,'PROCEDIMENTO_REPETIDO');
});
test('avanço novo reinicia a contagem e atividades independentes não são confundidas',()=>{
  const other={...c('outra frente','A',[{kind:'test',ref:'run-2'}]),front:'motorista'};
  const r=auditDevelopment(record([c('a','A',[e]),c('b'),other,c('c','A',[{kind:'merge',ref:'sha-3'}])]),inventory,today);
  assert.deepEqual(r.alerts,[]);assert.equal(r.fronts.frete.stagnation,0);
});
test('ignora bloqueio resolvido e alerta prazo vencido da dependência aberta',()=>{
  const b={id:'B1',front:'frete',owner:'coord',firstSeen:'2026-12-25',reviewBy:'2026-12-27',hypothesis:'causa',attempt:'log',next:'alternativa',status:'open'};
  const r=auditDevelopment(record([], [b,{...b,id:'B2',status:'resolved',resolution:'teste verde'}]),inventory,today);
  assert.deepEqual(r.alerts,[{front:'frete',code:'PRAZO_VENCIDO',id:'B1',ageDays:4}]);
  assert.throws(()=>auditDevelopment(record([],[{...b,status:'resolved'}]),inventory,today),/Solução sem evidência/);
});
test('rejeita datas inválidas, registros incompletos e evidência meramente documental',()=>{
  assert.throws(()=>auditDevelopment(record([c('t','A',[{kind:'report',ref:'x'}])]),inventory,today),/Evidência inválida/);
  assert.throws(()=>auditDevelopment(record([]),inventory,'2026-02-30'),/Data inválida/);
  assert.throws(()=>auditDevelopment(record([{...c('a'),strategy:''}]),inventory,today),/Ciclo inválido/);
});
