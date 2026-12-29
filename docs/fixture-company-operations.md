# Operações da empresa — E19 e consulta parcial E15

Fonte: Documento Mestre v19.0, pp. 18–20, linhas 758–824; E05 → E19 (p.13), E19 → E04/E15 (p.20), jornada 01 e retorno de operações. 

- Uma consulta autenticada e transacional ao banco fictício agrega apenas os fretes próprios, contagem de propostas por conversa e contratos que já têm profissional selecionado. Motoristas e ajudantes permanecem em seções e domínios distintos.
- E01 e E05 oferecem acesso a E19. E19 abre E04 com seleção do anúncio próprio e histórico de propostas; abre consulta parcial E15 com situação e profissional selecionado. Sem evolução automática de estado do contrato.
- Nenhum dado real, aceite, viagem, execução, taxa ou pagamento. Viagens e financeiro apresentam a indisponibilidade explícita; E19 → E16 e execução E15 permanecem pendentes de implementação/homologação.
- GET sem parâmetros nem mutação; identidade vem do cookie de sessão, papel de empresa confirmado na transação read-only, SQL parametrizado por proprietário. Não retorna dados de outras empresas nem IDs de caminhoneiros.
- Teste de HTTP/DB verifica empresa proprietária, empresa diversa, perfis profissionais, sessão encerrada, contagem e distinção de contratos; teste de browser confirma navegação e retorno.
