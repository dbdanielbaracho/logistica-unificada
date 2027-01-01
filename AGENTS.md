# Instruções obrigatórias para desenvolvimento

## Fonte da verdade

1. O **Documento Mestre v19.0** (Documento_Mestre_Logistica_Unificada_v19_Diagnostico_e_Fechamento) é a referência funcional principal. A documentação posterior aprovada pelo proprietário substitui apenas as seções alteradas, preservando as demais.
2. Antes de alterar qualquer tela, rota, contrato, formulário ou regra, identificar a jornada e a tela (códigos E/C/M/H/G) no Mestre e indicar a seção correspondente no PR.
3. Preservar os quatro perfis: empresa, caminhoneiro com veículo, motorista sem veículo e ajudante. Preservar 17 jornadas numeradas, mapeamento de ações e todos os estados necessários de cada tela.
4. Minimizar passos sem remover obrigatoriedades; toda ação deve ter estado, resultado e destino documentados tanto na experiência web quanto na mobile.
5. Origem e destino são campos fundamentais para publicação e busca de fretes. A busca pública documenta destino opcional, raio 50/100/200 km, veículos e carrocerias; nunca transformar isso em regra universal de publicação sem prova.

## Divergências ou lacunas

1. Não inventar funcionalidade, regra de negócio, taxa, prazo, campo obrigatório, fornecedor ou método financeiro.
2. Em caso de inconsistência: (a) registrar a divergência; (b) consultar primeiro documentação, site e termos oficiais da plataforma de referência; (c) comparar versões e datas; (d) consultar normas oficiais quando aplicáveis; (e) registrar URLs, trechos resumidos, data da consulta e confiança em `docs/evidencias.md`; (f) implementar somente a parte confirmada.
3. Sem prova pública ou acesso autorizado, deixar explicitamente como `BLOQUEADO_POR_EVIDENCIA`, escrever critério de desbloqueio e não simular uma operação real.
4. Requisitos gerais de engenharia (validação, RBAC, logs seguros, LGPD, acessibilidade WCAG 2.2, OWASP ASVS) podem ser adotados como controles técnicos, sem alterar a regra comercial.
5. Não copiar código, marca, identidade visual, textos protegidos ou dados privados dos concorrentes. O produto utiliza identidade própria roxa.

## Financeiro — isolamento obrigatório

- Frete e serviço profissional são domínios distintos, com fluxos financeiros próprios, sujeitos à documentação original e homologação.
- Proibido inventar carteira híbrida, escrow, meio de pagamento, comissões, retenções, antecipações ou multas.
- Até integrações e contratos serem aprovados, interface, backend e dados devem indicar explicitamente operações reais desabilitadas.

## Qualidade e entrega

- Para cada mudança: registrar fonte do requisito, telas afetadas, destino dos botões, esquema de dados, validações, casos de erro, testes e impacto de segurança e privacidade.
- Não declarar pronto em produção sem teste de integração, homologação e evidência operacional no Railway.
- Não expor segredos, credenciais, dados reais de pessoas, tokens ou URLs internas no repositório público.
- Usar branches e PRs para futuras mudanças de negócio, preferindo testes automatizados e revisão antes de merge.
- Se Documento Mestre não estiver materializado neste repositório, solicitar ou ler a versão controlada antes de construir novas funcionalidades de negócio. **Este AGENTS.md não substitui o Documento Mestre.**

## Execução contínua e controle de bloqueios — determinação de 29/12/2026

As dez diretrizes do proprietário são obrigatórias e complementam a fonte da verdade. O procedimento e o registro único estão em [docs/development-execution.md](docs/development-execution.md) e [docs/development-cycle.json](docs/development-cycle.json).

1. Detectar preventivamente dependências, risco de integração, CI, ambiente, acesso, segurança e prazo antes de iniciar cada frente.
2. Investigar e corrigir a causa raiz com evidência primária; preservar cobertura obrigatória.
3. Após dois ciclos consecutivos sem evidência nova na mesma frente, mudar efetivamente o método no próprio ciclo e registrar hipótese e alternativa.
4. Não repetir comandos, consultas ou reruns idênticos que falharam sem mudança verificável; se bloqueado, executar outra frente independente no mesmo ciclo.
5. Executar frentes independentes em paralelo quando disponíveis, com propriedade explícita de arquivos/PR, integração coordenada e revisão de conflitos.
6. Priorizar pendências de integração acumuladas e caminho crítico; não empilhar PRs dependentes. Integrar só com SHA conferido, gates verdes e deploy acompanhado.
7. Executar `node scripts/check-development-cycle.mjs` e `node --test tests/development-cycle.test.mjs tests/mestre-progress.test.mjs` em cada ciclo, atualizar o registro e corrigir alertas. O CI não substitui o acompanhamento de blockers.
8. Relatar contagens e percentuais reais por perfil: evidência técnica parcial, homologação, restante e desconhecido, separadamente; nunca igualar deploy saudável a produto concluído.
9. Centralizar decisões, responsáveis, bloqueios, hipóteses, evidências, testes e PRs no GitHub. Evitar documentos duplicados; registrar o delta e os critérios de desbloqueio.
10. Continuar autonomamente por ciclos até conclusão integral do Mestre, sem novo comando; solicitar intervenção somente em dependência externa comprovadamente indelegável. Nenhuma ativação comercial sem homologação.

## Oito frentes especializadas — determinação complementar de 29/12/2026

- Coordenação: priorizar caminho crítico, distribuir tarefas, mapear dependências e reservar arquivos/branches; integrar sem duplicidade.
- Arquitetura: contratos, integração e qualidade técnica; frontend: telas web/mobile do Mestre; backend: APIs e regras; dados: esquema, integridade, segurança e desempenho; QA: testes funcionais, integração e regressão; DevOps: CI/CD, GitHub e Railway; auditoria: produtividade, bloqueios, retrabalho e aderência ao Mestre.
- Acionar agentes independentes somente quando efetivamente disponíveis. Registrar identificador, tarefa, início/fim, arquivos, PR/SHA, testes e resultado; comprovar sobreposição temporal antes de declarar paralelismo. Sem agentes, executar diretamente e distinguir chamadas concorrentes de agentes independentes. Não provisionar recursos pagos sem autorização.
- Executar frentes independentes simultaneamente quando possível; dependências explícitas e propriedade exclusiva de arquivos evitam conflitos. Frente bloqueada não impede trabalho independente.
- Medir entregas funcionais por ciclo (ações novas implementadas, integradas e testadas), separando evidência parcial e homologação; consultas e relatórios não contam como entrega funcional.
- Auditoria deve conferir evidências independentemente quando houver agente disponível; caso contrário registrar revisão própria, sem alegar independência. Após dois ciclos estagnados mudar método no próprio ciclo.
- Critério de pronto: requisito rastreado ao Mestre, implementação, integração, testes aprovados e validação; homologação comercial e deploy verificados separadamente. Não encerrar ciclo apenas com diagnóstico se houver ação autorizada disponível.
