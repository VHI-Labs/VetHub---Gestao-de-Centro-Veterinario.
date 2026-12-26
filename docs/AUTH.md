# Autenticação e rotas — implementação legada

> **Atenção:** este documento descreve a implementação atual/legada da aplicação web baseada em Supabase Auth. Não representa a arquitetura-alvo do VetHub. Para as decisões futuras de identidade e sessões, consulte [ADR 0001 — Autenticação e gerenciamento de sessões](adr/0001-authentication-sessions.md) e o [contrato de identidade, tenants e autorização](BACKEND_IDENTITY_TENANCY_AUTHORIZATION.md).

## Tecnologia atual

Autenticação via **Supabase Auth** (email/senha). Sessão gerenciada pelo `AuthContext` (`src/context/AuthContext.tsx`).

## Fluxo de login atual

```
Usuário → Login.tsx
  → signIn(email, password)
    → supabase.auth.signInWithPassword()
  → onAuthStateChange detecta sessão
  → ensureProfile(): cria user_profiles se não existir
  → fetchProfile(): carrega role, unidade, funcoes, companyId, unitId
  → Redireciona conforme o perfil legado
```

## Comportamentos legados documentados

- O fluxo antigo descreve promoção automática do primeiro usuário a administrador. Esse comportamento é um risco e **não deve ser reproduzido** no backend novo.
- O fluxo antigo utiliza `force_password_change` em `user_profiles`.
- A proteção de rotas e os papéis descritos abaixo pertencem à aplicação atual e não substituem autorização server-side.
- As rotas públicas de triagem e TV são comportamentos existentes; os futuros dispositivos deverão ter identidade e credenciais próprias, com escopo mínimo.

## Rotas e papéis atuais

As rotas, roles e permissões abaixo são referências de caracterização do sistema legado. Devem ser reavaliadas no inventário de paridade; não devem ser copiadas automaticamente para o novo modelo.

| Conceito legado | Observação |
|---|---|
| `admin`, `coordinator`, `user` | Papéis globais legados; no alvo, papéis e permissões são atribuídos por tenant/unidade. |
| `funcoes` | Array de permissões legado; no alvo, usar concessões explícitas e auditáveis. |
| `companyId`, `unitId` | Referências legadas; não provam autorização. |
| `ProtectedRoute` | Proteção de navegação, não fronteira de segurança. |
| Primeiro usuário vira admin | Risco legado; proibido como regra de bootstrap do novo backend. |
| Troca de unidade | Deve validar membership e escopo no servidor no modelo novo. |

## Migração

- Manter Supabase Auth durante a transição controlada, sem desligamento implícito.
- Mapear identidades existentes e conflitos antes de qualquer migração.
- Não copiar roles globais diretamente para memberships sem revisão.
- Não promover usuários automaticamente.
- Não alterar usuários ou sessões de produção nesta etapa.
