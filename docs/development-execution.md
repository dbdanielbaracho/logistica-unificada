# Execução contínua — decisão do proprietário de 29/12/2026

Aplica-se somente à Logística Unificada. AGENTS.md e Mestre v19 permanecem obrigatórios. Este procedimento não autoriza ativar pagamentos, contratos comerciais, dados reais ou copiar terceiros.

## Um ciclo, uma entrega verificável
- Início: comparar main, PRs, incidentes, testes e deploy mais recentes com o último registro. Revisar os bloqueios por idade e dependência; investigar CI e logs primários em vez de repetir consultas. Se ambiente não tiver checkout, recuperar fontes pela API GitHub e rodar testes no scratch ou CI sem contornar TLS.
- Paralelismo: cada frente independente recebe um responsável, escopo, branch e arquivos exclusivos; registrar dependências. Coordenação resolve arquivos comuns e merge. Em caso de dependência, testar a frente bloqueada e passar imediatamente à seguinte; nunca criar cadeia de PRs dependentes sem aceite. Não confundir simultaneidade de consultas com entregas funcionais.
- Avanço: PR de código com teste novo/aprovado, correção comprovada ou integração/deploy verificado, ligado a SHA/artefato. Mudança apenas de relatório, descoberta de ferramenta e repetição de resultado não contam.
- Bloqueio: registrar primeira ocorrência, prazo de reavaliação, responsável, hipótese fundamentada, procedimento tentado, resultado e próximo passo. Após dois ciclos sem avanço novo naquela frente, registre mudança de método efetiva e evidência da tentativa alternativa. Não esperar comando; buscar outro trecho independente. Se a dependência externa for indelegável, informar o passo específico ao proprietário.
- Integração: revisar diff, verificar testes obrigatórios e SHA do head, resolver conflitos/CI; só então merge. Confirmar deploy do mesmo SHA e smoke operacional; até lá não declarar implantado. Priorizar regressões e PRs em aberto antes de abrir dependentes.
- Fim: atualizar docs/development-cycle.json com novos ciclos, bloqueios e referências; manter registros recentes suficientes para avaliar duas ocorrências por frente. Não apagar bloqueios encerrados; registrar solução. Registrar evidências de ações do Mestre em docs/mestre-v19-inventory.json somente quando comprovadas. O script mede evidências parciais e aceites por perfil, e sinaliza estratégia não alterada, procedimento repetido e prazo vencido. Não usar resultados sintéticos como homologação.

## Controle executável
`node scripts/check-development-cycle.mjs` verifica o registro contra o inventário. `npm test` executa o teste de regressão do controle. Alertas indicam ações de coordenação e precisam ser resolvidos; não são motivo para paralisar uma frente independente. O registro é atualizado a cada rodada pelo agente responsável: o script não coleta dados de GitHub/Railway sozinho e não substitui a verificação da origem das evidências.

## Ponto de partida comprovado
PR #108 integrado em 29/12/2026, commit 564ce50efcefd5ddec879ecd9129751ac9bcb087. Três workflows aprovados, incluindo interações de negociação Chrome com duas sessões e viewports desktop/mobile no teste Next + PostgreSQL. Railway deployment f443e912-a657-4f90-a958-ffd624f95b52 SUCCESS no mesmo SHA. A rota de simulação não representa uma operação comercial ativa. O monitor deve acompanhar novo deploy e smoke em cada merge.

Acompanhar o desenvolvimento integral conforme as 107 ações documentadas, sem atribuir percentual de código global não auditado. Nenhuma pendência comercial pode ser encerrada apenas por aprovação de CI.
