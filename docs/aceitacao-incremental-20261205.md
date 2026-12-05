# Matriz incremental de aceitação — 2026-12-05

Escopo documental: Mestre v19, 17 jornadas, 43 telas-base, 107 ações. Não somar esses totais como entregas. Esta matriz técnica não substitui o Mestre nem autoriza novas regras comerciais.

| Controle | Critério de aceitação | Evidência exigida | Estado |
|---|---|---|---|
| SEC-01 Sessão | Sessão válida aceita; ausente, expirada e revogada recusadas | Teste HTTP nas rotas reais e persistência | NÃO VERIFICADO |
| SEC-02 Permissão | Cada perfil acessa apenas recursos autorizados; acesso cruzado recusado | Teste HTTP com quatro perfis fictícios | NÃO VERIFICADO |
| DB-01 Persistência | Registro permanece após reinício; falha transacional não grava parcialmente | Teste PostgreSQL isolado | NÃO VERIFICADO |
| FRE-01 Fretes | Publicação e busca conforme Mestre, sem misturar contratação | Teste E2E com fixtures | NÃO VERIFICADO |
| PRO-01 Contratação | Fluxo independente de fretes | Teste E2E com fixtures | NÃO VERIFICADO |
| FIN-01 Isolamento | Operações reais desabilitadas sem homologação | Teste negativo HTTP e interface | NÃO VERIFICADO |

Percentual geral: N/D até inventário integral e evidências por requisito. Cada linha técnica deve ser vinculada às ações do Mestre antes de integrar o denominador funcional. Não contar testes isolados como homologação. Registrar commit, teste, CI, deploy e evidência operacional para cada aceite.

## Registro de impedimentos
- Mestre integral: não recuperado nesta rodada; issue #1; não inferir códigos de tela. Alternativa: recuperar versão controlada da biblioteca e mapear incrementalmente.
- Rodadas anteriores sem escrita: causa técnica não demonstrada; alternativa executada nesta rodada: commit documental em branch existente, sem modificar produção.
