# Critério de medição funcional — v19

Inventário declarado: 17 jornadas, 43 telas-base, 107 ações. Não constitui evidência de entrega. Até recuperar e reconciliar os identificadores originais, o denominador auditado permanece indisponível.

Cada ação deve ter identificador original, jornada, tela, seção do Mestre, módulo, implementação, testes positivos/negativos/limites, resultado de CI, evidência de implantação e homologação aplicável. Não atribuir identificadores inventados.

Uma ação conta como concluída somente quando todos os critérios aplicáveis forem comprovados. Ações bloqueadas permanecem no denominador. Percentual concluído = 100 × ações aceitas / total de ações reconciliadas; restante = 100 − concluído. Não calcular se inventário incompleto, duplicado ou divergente. Controles técnicos e fixtures não contam como ações comerciais.

## Registro de impedimentos
- 2026-11-29: matriz integral não reconciliada; fonte AGENTS.md e docs/implementacao.md exigem Mestre integral. Próxima alternativa: recuperar arquivo original da biblioteca e extrair ações com referência de seção. Não declarar homologação.
- PR #77: implantação confirmada no Railway, deployment 6ca90b28-3b35-4534-90ca-111f73ddf006, commit 6493b0aa4558f6def1d6ea115e2f3ecdc601e9ee. Evidência técnica, não aceite comercial.
