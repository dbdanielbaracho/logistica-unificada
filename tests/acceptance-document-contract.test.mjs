import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const doc = readFileSync(new URL('../docs/implementacao.md', import.meta.url), 'utf8');
test('documentary scope must not be treated as delivered software', () => {
  assert.match(doc, /43 telas-base, 17 jornadas e 107 ações especificadas/);
  assert.match(doc, /inventário documental, não do software entregue/);
});
test('readiness requires integration and external evidence', () => {
  assert.match(doc, /código, testes, implantação e evidência contratual\/regulatória/);
  assert.match(doc, /Infraestrutura online não equivale a plataforma comercial pronta/);
});
