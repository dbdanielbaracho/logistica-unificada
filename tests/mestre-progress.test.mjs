import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
const {actions} = JSON.parse(readFileSync(new URL('../docs/mestre-v19-inventory.json', import.meta.url)))
test('Relatório por perfil distingue evidência parcial e homologação', t => {
  for (const a of actions) {
    if (!a.partialEvidence) continue
    assert.equal(a.status, 'pending')
    for (const path of [...a.partialEvidence.test.split(/;\s*/), a.partialEvidence.source].filter(Boolean))
      assert.ok(existsSync(new URL('../'+path, import.meta.url)), a.id+' sem arquivo '+path)
  }
  for (const profile of ['G','E','C','M','H','Total']) {
    const rows = actions.filter(a => profile==='Total'||a.screen.startsWith(profile))
    assert.ok(rows.length)
    const partial = rows.filter(a=>a.partialEvidence).length
    const accepted = rows.filter(a=>a.status==='accepted').length
    const rate = (accepted*100/rows.length).toFixed(1)
    t.diagnostic(profile+' | ações '+rows.length+' | parciais '+partial+' | homologadas '+accepted+' ('+rate+'%) | pendentes '+(rows.length-accepted)+' ('+(100-rate).toFixed(1)+'%)')
  }
})
