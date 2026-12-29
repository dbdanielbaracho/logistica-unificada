# Propostas em simulação

Mestre v19, jornadas 01 e 09, pp. 13 e 22–23. Em desenvolvimento local com fixtures, publicar como empresa em E04. Em sessão separada, localizar o anúncio com conta de caminhoneiro, abrir C03 e escolher Negociar / contato para acessar a conversa C04. Informar preço ou condições fictícias. Na empresa escolher Ver propostas e Abrir proposta (E05). Responder, atualizar o histórico como caminhoneiro e conferir a resposta. Voltar às propostas retorna à lista. Fretes sem proprietário ficam excluídos.

A migração 006 cria uma conversa por frete e caminhoneiro, com histórico de mensagens em centavos e texto. A API local exige sessão, papel e vínculo, usa consultas parametrizadas, limite de corpo e origem estrita. O identificador de envio permite repetir uma tentativa sem duplicação. Conta não autorizada, conflito, texto inválido e falha de serviço têm erros próprios. Usar somente dados fictícios.

Cobertura em tests/fixture-freight-negotiations.test.mjs e tests/fixture-session-next.test.mjs (Next + PostgreSQL). Não há aceite comercial, transmissão de contatos reais, integração financeira, criação de viagem, operações E19 ou recebimentos C06 nesta entrega. Sem homologação comercial.
