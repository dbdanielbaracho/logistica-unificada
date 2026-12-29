# Prevenção de exposição das simulações — 29/12/2026
Controle de engenharia exigido pelo AGENTS.md (segurança, isolamento comercial, integração e deploy). Não altera a jornada, regra comercial, pagamentos nem homologação funcional do Mestre v19.

**Causa raiz da lacuna:** CI verifica as rotas fixture em ambiente de desenvolvimento e os guards unitariamente; o último build de produção não era iniciado e interrogado por um teste de isolamento. O smoke Railway/domínio personalizado verificava health, cabeçalhos e paths de arquivos sensíveis, não a superfície crescida de simulações.

**Correção:** o gate Quality gates passa a iniciar o build Next de produção com flag fixture intencionalmente ativada, sem DB e sem marcadores Railway; exige HTTP 404 de todas as rotas estáticas fixture e páginas de simulação, incluindo parâmetros válidos dos três perfis da tela de profissionais. O monitor externo executa o mesmo contrato em jobs independentes nos dois domínios. Novas rotas estáticas são descobertas automaticamente; rotas dinâmicas exigem definição explícita de probes, evitando cobertura falsa. Falhas concorrentes são agregadas num ciclo, sem interromper as demais sondagens.

**Privacidade e escopo:** apenas GET sem credenciais, cookies, corpo ou redirecionamento; nenhum login ou alteração de dados. Sem leitura/impressão de corpo da resposta. Origem externa deve ser HTTPS; HTTP somente 127.0.0.1 em teste explícito. Resultado comprova isolamento de GET, não segurança integral, regras comerciais ou homologação. Os testes de mutação autenticada pertencem ao CI dedicado de desenvolvimento.

**Execução:** npm test; npm run build; FIXTURE_PRODUCTION_TEST=1 node --test tests/fixture-isolation-production.test.mjs; SMOKE_BASE_URL=<origem HTTPS autorizada> node scripts/check-fixture-isolation.mjs. Evidência operacional externa somente após execução dos jobs/smoke real.
