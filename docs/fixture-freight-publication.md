# E01–E04: publicação de frete em simulação
Fonte: Documento Mestre v19.0, seção 3, telas E02–E04 (pp. 11–13). E02: origem, destino, tipo de carga, peso/volume, veículo/carroceria, coleta, condições. E03: resumo, publicar e editar. E04: anúncio publicado, voltar ao painel e negociação.

- E01: entrada na área empresa existente; link Publicar frete leva a E02.
- E02: revisar → E03; cancelar → área empresa. As opções são exclusivamente as categorias e locais já existentes da massa sintética, não regras universais do produto. Peso/volume, data e condições não foram tornados obrigatórios por falta de confirmação.
- E03: edição → E02, publicar → POST autenticado, E04 apenas após persistência. Erros permitem retornar à edição; repetição recupera somente anúncio próprio.
- E04: confirmação, lista própria e retorno ao painel. Propostas/E05 não implementadas. A nova publicação passa a aparecer na busca e detalhe C02/C03.
- Migração 005: owner_id, peso/volume, data, condições; mantém 30 registros iniciais sem proprietário. O servidor determina o proprietário pelo cookie de sessão, revalida a função empresa com transação e trava de papel no banco; não devolve IDs de proprietários aos caminhoneiros. Identificadores UUID v4 sintéticos, unicidade e parâmetros SQL. GET privado sem cache e POST localhost com Origin estrita, JSON limitado, sem dados reais.
- Testes locais de validação, HTTP e compatibilidade com busca; teste Next HTTP/PostgreSQL inclui criação, listagem por proprietário, acesso recusado, duplicidade, detalhe, logout. A rota e a tela só existem em desenvolvimento com fixtureModeEnabled; nenhum fluxo financeiro ou negociação real foi ativado.
- Não altera o inventário de homologação das 107 ações: testes sintéticos não são prova de operação comercial ou equivalência de referência.
