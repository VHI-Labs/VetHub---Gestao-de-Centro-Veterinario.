# ADR 0001 — Autenticação e gerenciamento de sessões

- **Status:** proposta para revisão
- **Data:** 2026-12-26
- **Escopo:** identidade central VHI Labs, clientes web/desktop e credenciais de dispositivos
- **Não escopo:** escolha do fornecedor de identidade, schema físico, implementação de login, migração do Supabase ou autorização offline definitiva

## Contexto

O VetHub está migrando gradualmente de uma aplicação React/Vite dependente do Supabase para uma arquitetura com API central NestJS, PostgreSQL, desktop Tauri 2 e Local Bridge independente em Rust/SQLite.

A autenticação precisa funcionar para clientes web e desktop sem confundir identidade com vínculo a clínica. Uma identidade profissional pode possuir memberships independentes em vários tenants, mas só acessa aqueles em que possui vínculo ativo. CNPJs diferentes permanecem isolados. O backend que executa cada operação continua responsável pela autorização.

O documento legado `docs/AUTH.md` descreve o comportamento atual baseado em Supabase Auth e não deve ser interpretado como arquitetura-alvo.

## Decisão proposta

### 1. Separar identidade, perfil, vínculo e sessão

- **Identity:** conta e meios de autenticação da pessoa.
- **Professional:** perfil profissional associado à identidade.
- **Membership:** vínculo explícito, revogável e independente com cada tenant.
- **Session:** estado de autenticação de um cliente/dispositivo; não concede acesso automático a clínica.
- **Authorization context:** tenant, unidade, papéis e permissões validados para cada operação.

O identificador de login profissional poderá usar o domínio lógico `@vethub`, sem pressupor caixa postal real. Política de emissão, verificação, recuperação e alteração desse identificador deverá ser definida antes do rollout.

### 2. Usar um provedor de identidade compatível com OpenID Connect (OIDC)

A API central será um resource server: validará tokens emitidos por um provedor OIDC e aplicará as políticas de autorização do VetHub. Não implementar algoritmos criptográficos, emissão de tokens ou protocolo de autenticação próprio.

A escolha entre provedor gerenciado e hospedagem própria permanece pendente em ADR específica. A seleção deverá considerar custo total, disponibilidade, recuperação de conta, MFA, exportabilidade, residência/privacidade dos dados, suporte a clientes nativos e capacidade de operação/backup.

### 3. Separar estratégia de sessão por tipo de cliente

**Web (browser):**
- Preferir padrão BFF (Backend for Frontend) ou camada de sessão server-side.
- Cookie de sessão `HttpOnly`, `Secure` e `SameSite` adequado ao fluxo.
- Não persistir refresh tokens em `localStorage`, `sessionStorage` ou IndexedDB.
- Aplicar proteção CSRF quando a autenticação usar cookies automaticamente enviados pelo navegador.
- Rotacionar identificador de sessão após login, reautenticação e mudanças sensíveis.

**Desktop Tauri 2:**
- Access token de curta duração mantido em memória sempre que possível.
- Refresh credential armazenada no cofre seguro do sistema operacional via integração nativa suportada, nunca em arquivo de configuração, SQLite da aplicação ou armazenamento web comum.
- Não embutir client secret compartilhado no instalador.
- Logout remove credenciais locais e solicita revogação/encerramento remoto quando online.
- Avaliar fluxo OAuth 2.0 Authorization Code com PKCE e navegador do sistema, sem fluxo implícito ou credenciais de usuário embutidas no app.

Os tempos de vida, limites de inatividade e política de sessões simultâneas serão definidos após prova técnica e análise de risco; não fixar números sem teste.

### 4. Refresh, revogação e eventos de segurança

- Refresh credentials devem ser rotativas, de uso único por rotação, com detecção de reutilização quando suportada pelo provedor.
- Sessões devem ser identificáveis por instalação/dispositivo e revogáveis individualmente.
- Disponibilizar encerramento da sessão atual, encerramento de outras sessões e revogação administrativa conforme permissão.
- Mudança de senha, recuperação de conta, bloqueio da identidade, suspeita de comprometimento e encerramento de membership devem acionar reavaliação/revogação apropriada.
- A API não deve confiar em claims de papel/permissão de longa duração como fonte definitiva. Claims podem identificar a identidade e contexto de autenticação; membership, tenant, unidade, licença e permissões precisam ser revalidados no servidor.
- Registrar eventos de login, falha, logout, refresh/reuso suspeito, recuperação, MFA, bloqueio e revogação, com metadados mínimos e sem registrar tokens ou senhas.

### 5. MFA e recuperação de conta

- O desenho deve suportar MFA, com política obrigatória para operadores administrativos da VHI Labs e opção/política configurável para clínicas conforme risco.
- Recuperação deve provar controle de um fator/canal previamente verificado ou seguir processo administrativo auditável.
- Não permitir que suporte redefina credenciais ou assuma identidade sem fluxo formal, autorização e auditoria.
- O mecanismo de entrega/verificação do login `@vethub` é uma decisão pendente; não presumir e-mail funcional.
- Credenciais temporárias de convite não equivalem a membership ativo. O acesso ao tenant só começa após aceite/aprovação e ativação do vínculo conforme política da clínica.

### 6. Dispositivos e Local Bridge

- Dispositivos LAN/TV e instalações do Local Bridge possuem identidade própria, separada da identidade humana.
- Pareamento usa código/QR temporário, de uso único e aprovado por pessoa autorizada.
- Cada dispositivo recebe credencial individual, escopada a tenant, unidade e finalidade, com rotação e revogação.
- IP, hostname, Origin, CORS ou presença na LAN não autenticam um dispositivo.
- A credencial do dispositivo não pode ser usada para login humano nem ampliar permissões.
- O Local Bridge valida separadamente identidade do usuário, membership, escopo e autorização operacional.

### 7. Operação offline

Autenticação online e autorização offline são mecanismos distintos.

- O Local Bridge poderá aceitar operações offline somente com autorização/lease previamente provisionada, vinculada a identidade, membership, tenant, unidade, dispositivo e escopo.
- A lease terá validade limitada e assinatura verificável; não será um refresh token reutilizável nem uma sessão online permanente.
- Suspensão/revogação ocorrida enquanto desconectado só será conhecida após reconexão ou expiração da lease. Esse risco deve ser limitado por prazo e escopo.
- Duração, renovação, tolerância de relógio, comportamento após expiração e política de revogação offline permanecem pendentes e bloqueiam o piloto.
- Eventos já aceitos localmente permanecem íntegros e sincronizáveis após expiração; expiração bloqueia novas operações protegidas, não apaga dados pendentes.

## Fluxos conceituais

### Login profissional
1. Cliente inicia autenticação no provedor OIDC pelo fluxo adequado ao tipo de cliente.
2. Provedor autentica a pessoa e aplica os fatores exigidos.
3. Cliente/BFF recebe resultado de autenticação; tokens não são expostos desnecessariamente ao JavaScript.
4. API valida emissor, audiência, assinatura, validade e requisitos de autenticação.
5. API resolve a identidade interna e retorna perfil e tenants com memberships ativos.
6. Usuário seleciona tenant e, quando aplicável, unidade.
7. Cada operação protegida revalida membership, escopo, estado e permissão.

### Troca de tenant/unidade
1. Cliente solicita novo contexto.
2. API confirma membership ativo e escopo para o tenant/unidade escolhidos.
3. Contexto anterior é substituído, sem herdar permissões.
4. Requisições subsequentes validam o novo contexto server-side.

### Encerramento e revogação
1. Cliente solicita logout/revogação.
2. API/provedor encerra ou revoga a sessão/refresh credential conforme suporte.
3. Cliente elimina credenciais locais.
4. Sessões/dispositivos e memberships afetados são marcados para revalidação.
5. O Local Bridge recebe atualização quando online; offline continua limitado pela lease vigente.

## Requisitos de segurança

- TLS em toda comunicação fora do loopback estritamente controlado.
- Validar issuer, audience, assinatura, algoritmo permitido, expiração e nonce/state/PKCE conforme o fluxo.
- Não aceitar tokens em query string.
- Não registrar senhas, access tokens, refresh tokens, códigos de recuperação ou segredos.
- Rate limit e proteção contra enumeração em login/recuperação.
- Respostas de erro não revelam se uma conta existe.
- Proteção contra CSRF para sessões cookie e validação rigorosa de redirect URI.
- Cookies e credenciais com escopo mínimo.
- Segredos de servidor armazenados em secret manager; nenhum segredo administrativo no frontend ou instalador.
- Revogação de membership e bloqueio de identidade precisam ser refletidos nas próximas operações online.
- Testes negativos para acesso a tenant sem membership, membership suspenso/revogado, unidade de outro tenant, sessão expirada, refresh reutilizado e dispositivo revogado.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| Implementar autenticação e emissão de tokens do zero no NestJS | Rejeitada: aumenta risco criptográfico e custo de manutenção. |
| Continuar com Supabase Auth como arquitetura definitiva | Não escolhida como alvo: conflita com a direção de backend próprio; pode continuar durante migração controlada. |
| Provedor OIDC + autorização própria no VetHub | Recomendada: separa autenticação padronizada da autorização multi-tenant e permite clientes web/desktop. |
| Um único bearer token persistido em localStorage para todos os clientes | Rejeitada: exposição desnecessária a XSS e armazenamento inadequado para desktop. |

## Consequências

**Positivas**
- Identidade humana não se confunde com tenant ou papel.
- Autenticação padronizada sem implementar criptografia própria.
- Sessões adequadas aos diferentes ambientes web e desktop.
- Revogação e auditoria explícitas.
- Identidade de dispositivos separada de usuários.

**Custos e limitações**
- Operar ou contratar provedor OIDC.
- Implementar BFF/sessão web e armazenamento seguro nativo no desktop.
- Planejar indisponibilidade do provedor e renovação de leases offline.
- A autorização local exige sincronização e revogação limitada por validade offline.

## Pendências para ADRs/decisões seguintes

1. Selecionar provedor OIDC (gerenciado ou self-hosted) por comparação documentada.
2. Definir BFF e hospedagem da sessão web.
3. Validar OAuth Authorization Code + PKCE no Tauri 2 e cofre de credenciais no Windows.
4. Definir MFA, recuperação e verificação do identificador `@vethub`.
5. Definir duração de access/refresh/session, inatividade e sessões simultâneas com base em risco.
6. Definir formato, assinatura, validade e renovação da lease offline.
7. Definir modelo físico de Identity, Session, Device e eventos de segurança em ADR/schema separado.

## Critérios de aceite da ADR

- [ ] Separação entre Identity, Professional, Membership, Session e Device compreendida.
- [ ] Fluxos web, desktop e dispositivo revisados.
- [ ] Segurança de refresh, revogação, MFA e recuperação revisada.
- [ ] Limites da autorização offline documentados.
- [ ] Provedor e tempos de vida permanecem explicitamente pendentes até ADR/prova técnica.
- [ ] Nenhuma implementação, migration, alteração de produção ou desligamento do Supabase incluídos nesta proposta.
