# Controle técnico de cookie de sessão — 2026-12-02

Fonte: AGENTS.md, controles técnicos de segurança; nenhuma tela, ação comercial, pagamento ou rota ativada. Cookie host-only, Secure, HttpOnly, SameSite=Strict, rejeição de duplicidade e tokens não canônicos. Testes isolados com 30 tokens determinísticos fictícios; CI e integração ainda necessários. A política de duração deve ser fornecida pelo serviço de sessão; este módulo não substitui proteção CSRF nem autorização.

## Registro ANTILOOP
- PR #84: HTTP 422 `Review Can not approve your own pull request`, registrado na rodada anterior. Causa: identidade autora. Não repetir autoaprovação; preservar revisão independente e controles da branch. PR aberto e mergeable na consulta de 02/12. Alternativa independente: este módulo e seus testes, sem depender do PR #84.
- PR #70 já integrado segundo histórico; PR #85 implantado (Railway 07ca92bb-4e1a-4128-9864-248e9b35ea88, SUCCESS).
- Percentuais funcionais não auditados; 30 tokens de teste não equivalem a 30 cadastros comerciais.
