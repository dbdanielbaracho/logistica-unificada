# Asaas Sandbox • teste técnico isolado

Jornadas 05 e 06 do Mestre v19 (E16 → E18 para frete, E16 → E17 para profissionais). Escolha do Asaas autorizada em 29/12/2026 apenas para teste. Nenhuma mudança nas telas, botões, banco, contratos, créditos ou repasses. Nenhuma rota pública. Sem operações reais.

Com Node 24.2+ em desenvolvimento, definir LU_ASAAS_MODE=sandbox e injetar LU_ASAAS_SANDBOX_KEY e LU_ASAAS_SANDBOX_CUSTOMER por gerenciador de segredos de teste do Logística. Usar cliente sintético sem notificações externas. Não reutilizar chaves de outro produto. Permissões de leitura e escrita de cobranças. Nunca versionar segredos.

Executar node scripts/asaas-sandbox.mjs frete ou node scripts/asaas-sandbox.mjs profissional. Cada execução cria uma cobrança fictícia nova de R$ 10 com vencimento em três dias, simula confirmação e consulta o resultado. Estes valores são dados de teste. A referência separa cada domínio. Em falha ou resposta incerta, consultar a referência no painel antes de repetir. Sem repetição automática. A confirmação não libera saldo. Testes offline com node --test tests/asaas-sandbox.test.mjs.

Fontes consultadas em 29/12/2026
- https://docs.asaas.com/reference/criar-nova-cobranca
- https://docs.asaas.com/reference/confirmar-pagamento
- https://docs.asaas.com/docs/testing-in-the-sandbox
