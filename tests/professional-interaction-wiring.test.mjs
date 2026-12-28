import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/app/simulacao/profissionais/fixture-professionals.tsx',import.meta.url),'utf8');
test('professional UI wires publish, apply and select to distinct actions',()=>{
 for(const action of ['publish','apply','select']) assert.ok(source.includes("mutate('"+action+"',"));
 assert.match(source,/method:'POST'/); assert.match(source,/JSON\.stringify\(\{action,type,id/);
});
test('professional UI preserves simulation warning and disables controls while busy',()=>{
 assert.match(source,/Nenhum contrato, pagamento ou serviço real/);
 assert.equal((source.match(/disabled=\{busy\}/g)||[]).length,5);
});
test('professional UI cancels stale reads and refreshes after mutation',()=>{
 assert.match(source,/return \(\)=>abort\.abort\(\)/); assert.match(source,/setVersion\(v=>v\+1\)/); assert.match(source,/if\(!response\.ok\)/);
});
