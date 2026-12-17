# AT-2026-12-17-01 — Entrada e autorização de área em simulação isolada

## Origem e rastreabilidade
Documento Mestre v19.0 recuperado na Biblioteca (DOCX `libfile_52c4a427a5648191b2ed31cdfe61210e`, 60 páginas, 2.840 linhas de texto extraído, leitura 1–2840 sem lacunas em 17/12/2026). Seções 3, 4 (Jornada 16), especificações G01/G03 e P17/P20/P21: uma conta pode habilitar múltiplas áreas; Entrada → Entrar → G03; seleção autoriza somente papéis/gravações pertinentes. Também vale a regra de não inferir campos internos indisponíveis. Ações G01/G03 parcialmente exercitadas; G02, recuperação, destinos completos E01/C01/M01/H01 e cadastro documental permanecem pendentes. Não se afirma homologação integral ou acesso autenticado aos concorrentes.

## Implementação
- `002_auth_accounts.sql` adiciona contas e papéis com PK, UNIQUE, FK e CHECK; nenhuma alteração destrutiva à tabela de sessões.
- Contas fictícias fixas, 30 identificadores com e-mail `example.invalid`, senha sintética hasheada com a primitiva scrypt já integrada, nenhum dado real. Uma conta tem os quatro papéis.
- `/api/fixture/session`: POST autentica apenas contas fictícias, GET resolve sessão e autoriza área no banco, DELETE revoga e limpa cookie. Cookies host-only Secure HttpOnly SameSite=Strict; rotação de sessão no login; validação de origem de mutações, limite de corpo, erros genéricos e cache proibido.
- `/simulacao/conta`: formulário acessível, mostra áreas efetivamente concedidas, valida seleção no servidor, encerra sessão. Não navega para rotas comerciais incompletas.
- Exclusivo de desenvolvimento explícito (`LOGISTICA_FIXTURES=1`, `NODE_ENV=development`, nunca Railway). Banco fixo local `session_test`; não utiliza DATABASE_URL. Rota e tela recusadas em produção. Sem cadastro real, telefone, recuperação, contratos, pagamento ou dados pessoais reais.
- TTL técnico de 30 minutos para a simulação; não é regra comercial. Não constitui aprovação do limite para produção.

## Executar em ambiente descartável
Usar PostgreSQL 16 local exclusivo, database/user/password `session_test` (somente credenciais sintéticas), sem dados prévios. O seed é propositalmente aditivo e falha se a tabela já existir; não apaga estruturas. Com dependências instaladas: `LOGISTICA_FIXTURES=1 node scripts/seed-fixture-auth.mjs`. Em seguida `LOGISTICA_FIXTURES=1 npx next dev --hostname localhost --port 3100`; acessar http://localhost:3100/simulacao/conta. Credencial de teste: `fixture-user-01@example.invalid` / `simulacao-ficticia-01`. Conta 30 permite as quatro áreas. Encerrar ambiente ao concluir. Não publicar a simulação na Internet.

## Aceite
- `node --test tests/fixture-session-http.test.mjs`: casos positivos, negativos, limite de corpo, sessão revogada/expirada, origem, negação cruzada, rotação e falha de banco; 3 testes locais aprovados em 17/12/2026.
- CI PostgreSQL: seed 30 contas sintéticas e `FIXTURE_NEXT_TEST=1 node --test tests/fixture-session-next.test.mjs` testa a rota Next real, os quatro papéis, persistência, 401/403 e logout. CI e deploy devem ser confirmados antes da integração.
- SEC-01/SEC-02/DB-01: avanço de implementação **somente isolado**, aceite integral continua pendente de CI e requisitos de produção, cadastro e permissões por registro de negócio.
- B01: recuperado o texto integral do Mestre, falta validar anexos visuais e inventário autenticado. B03: clone remoto experimental falhou com erro de certificado TLS (não desabilitado); estratégia alternativa: conector GitHub + testes em executor cloud + branch independente. Evidência: PR e checks. Ainda não se alterou banco/serviço Railway.
