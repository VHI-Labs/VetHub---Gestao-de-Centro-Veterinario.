# ADR 0002 — Avaliação de provedores de identidade

- **Status:** avaliação preliminar; fornecedor não selecionado
- **Data:** 2026-12-26
- **Relacionada:** [ADR 0001 — Autenticação e gerenciamento de sessões](0001-authentication-sessions.md)

## Objetivo

Comparar provedores OIDC para autenticar usuários e clientes do VetHub, considerando a arquitetura definida: API central NestJS, desktop Tauri 2, frontend web, Local Bridge Rust/SQLite e autorização multi-tenant própria.

## Princípio arquitetural obrigatório

O provedor de identidade autentica a pessoa e gerencia fatores/sessões. **O VetHub continua sendo a autoridade de autorização e tenancy.**

- Não usar organizações/tenants do IdP como fonte canônica de CNPJ, unidades ou memberships.
- Não confiar em roles de organização do IdP para conceder acesso clínico.
- O VetHub mantém seus próprios registros de Identity, Professional, Tenant, Unit, Membership, Device e concessões.
- O IdP fornece um identificador estável de sujeito (`iss` + `sub`) e evidências de autenticação; a API resolve a identidade interna e valida o contexto atual.
- Não sincronizar prontuários ou dados clínicos com o IdP.
- O login lógico `@vethub` não pressupõe uma caixa postal. O mecanismo de emissão/verificação é decisão separada.

## Critérios de avaliação

1. OIDC/OAuth 2.0 e Authorization Code + PKCE para desktop/nativo.
2. Integração com backend NestJS como resource server.
3. MFA, passkeys, recuperação e políticas de autenticação.
4. Rotação/revogação de refresh tokens e gestão de sessões.
5. Operação self-hosted versus serviço gerenciado.
6. Custo total previsível, incluindo infraestrutura e operação.
7. Maturidade, documentação, atualização, backup e observabilidade.
8. Possibilidade de migrar sem acoplar o domínio VetHub ao fornecedor.

## Comparação preliminar

| Provedor | Modelo | Pontos fortes | Custos/riscos para VetHub |
|---|---|---|---|
| **Keycloak** | Open source, self-hosted | OIDC/OAuth/SAML, MFA, passkeys, federação LDAP/AD, sessões, administração e controle de políticas; sem licença por usuário na edição comunitária. | Maior responsabilidade operacional: deploy, banco, HA, atualização, backup, monitoramento, hardening e resposta a incidentes ficam com a VHI Labs. |
| **ZITADEL** | Cloud e self-hosted Enterprise | OIDC; documentação explícita de apps nativos/desktop, incluindo Tauri, com PKCE; gestão de organizações, usuários e políticas. | Cloud Pro listado a US$100/mês com 25.000 DAU incluídos; plano self-hosted Enterprise sob consulta. Plano Free tem limite de 100 DAU. Verificar limites e custos reais do produto. |
| **Logto** | Cloud e open source self-hosted | Implementação OIDC, autenticação, aplicações M2M e opção de hospedar na própria infraestrutura; OSS Community listado como gratuito e sem limite de usuários/aplicações. | No Cloud Pro, RBAC, Organizations e MFA aparecem como add-ons separados; self-hosted Pro listado a US$249/mês anual. Confirmar quais recursos necessários estão no OSS e o esforço de operação. |
| **Auth0** | Serviço gerenciado | OIDC/OAuth, fluxos para aplicações nativas com PKCE, Organizations para cenários B2B, MFA e ecossistema maduro. | Dependência de fornecedor e cobrança por MAU/plano. A página consultada lista Essentials a partir de US$150/mês para B2B (500 MAU) e Free com até 25 mil MAU, sujeito a limites de recursos. Pode crescer de custo conforme escala e recursos. |

## Leitura para o VetHub

### Keycloak

É a opção mais direta se a prioridade absoluta for manter a identidade sob infraestrutura controlada pela VHI Labs e evitar licença SaaS por usuário. O custo financeiro da licença é baixo, mas o custo operacional não é zero. A equipe precisa assumir segurança, disponibilidade, atualizações, backup/restore e recuperação de desastre do serviço de identidade.

### ZITADEL

É o candidato mais interessante para uma prova gerenciada com integração nativa/desktop bem documentada. A documentação reconhece Tauri como exemplo de aplicação nativa e recomenda PKCE. O plano Cloud Pro publica preço e limite de DAU, enquanto self-hosted Enterprise exige cotação. O plano Free é útil para protótipo, mas seu limite de 100 DAU não deve ser confundido com capacidade de produção.

### Logto

É uma alternativa open source atraente para self-hosting. A oferta OSS Community declara autenticação/autorização completas e usuários/aplicações ilimitados. Porém, recursos comerciais como MFA obrigatório para membros do console e suporte oficial ficam em planos pagos; no Cloud Pro, Organizations, RBAC e MFA são add-ons. Precisamos validar o conjunto exato de recursos e o comportamento de organizações no OSS antes de considerá-lo equivalente a um produto B2B gerenciado.

### Auth0

Tem experiência gerenciada e documentação clara de PKCE para clientes nativos, além de Organizations para SaaS B2B. É uma boa referência de experiência e maturidade, mas o preço B2B publicado já começa em patamar maior que as alternativas Cloud de entrada. Não deve ser descartado sem cotação, mas não é o primeiro candidato se o objetivo for controlar custos no início.

## Recomendação preliminar

**Levar ZITADEL Cloud e Keycloak self-hosted para uma prova de conceito comparativa.** Manter Logto como terceiro candidato se a prova de conceito mostrar menor esforço operacional ou melhor aderência ao fluxo Tauri. Auth0 fica como referência gerenciada e opção de contingência caso suporte/SLA e velocidade de entrega justifiquem o custo.

Não escolher definitivamente nesta ADR. O fornecedor só será selecionado após testar o mesmo conjunto de cenários nos candidatos finalistas.

## Prova de conceito obrigatória

Executar nos dois finalistas, usando ambiente de teste sem dados reais:

1. Criar identidade profissional e autenticar com OIDC.
2. Fazer login no desktop Tauri 2 usando navegador externo e Authorization Code + PKCE.
3. Fazer login web via BFF/cookie seguro.
4. Demonstrar MFA e recuperação de conta.
5. Rotacionar refresh token e revogar uma sessão/dispositivo individual.
6. Demonstrar que uma identidade com memberships em dois CNPJs só acessa o tenant selecionado e autorizado pela API VetHub.
7. Revogar membership e confirmar bloqueio na próxima operação online, mesmo que o IdP ainda tenha sessão válida.
8. Validar logout e comportamento após indisponibilidade do IdP.
9. Medir esforço de deploy, atualização, backup/restore, logs e alertas.
10. Documentar custo mensal estimado para 100, 500, 2.000 e 10.000 usuários ativos, separando licença, infraestrutura e operação.

## Critérios eliminatórios

- Não suportar Authorization Code + PKCE para desktop/nativo.
- Exigir segredo compartilhado embutido no instalador.
- Não permitir validação OIDC padrão por JWKS/discovery.
- Impedir que o VetHub mantenha autorização independente do provedor.
- Não oferecer mecanismo adequado de MFA, revogação e recuperação.
- Não permitir exportar/migrar identidades ou manter um mapeamento estável de sujeito.
- Qualquer modelo que misture automaticamente clínicas/CNPJs ou conceda acesso por grupo econômico.

## Questões que permanecem abertas

- Serviço gerenciado ou self-hosted para a primeira versão.
- Região de hospedagem e requisitos contratuais/LGPD.
- Provedor de e-mail/OTP ou canal de recuperação do identificador `@vethub`.
- Estratégia de backup e recuperação de desastre do IdP.
- Custo real de operação e suporte.
- Se o IdP deve gerenciar passkeys ou se o VetHub exigirá política adicional na camada de produto.

## Fontes oficiais consultadas

- [Keycloak — visão geral e recursos](https://www.keycloak.org/)
- [Keycloak — guia de administração](https://www.keycloak.org/docs/latest/server_admin/)
- [ZITADEL — preços](https://zitadel.com/pricing)
- [ZITADEL — aplicações e PKCE para nativo/desktop](https://zitadel.com/docs/guides/manage/console/applications-overview)
- [ZITADEL — guia OIDC e PKCE](https://zitadel.com/docs/guides/integrate/login/oidc/login-users)
- [Logto — preços Cloud](https://logto.io/pricing)
- [Logto — preços self-hosted](https://logto.io/pricing/self-hosted)
- [Auth0 — preços](https://auth0.com/pt/pricing)
- [Auth0 — Authorization Code + PKCE](https://auth0.com/docs/get-started/authentication-and-authorization-flow/authorization-code-flow-with-pkce)

> Preços e limites são referências públicas consultadas em 26/12/2026; podem mudar e não substituem cotação, análise contratual ou validação de recursos no plano escolhido.
