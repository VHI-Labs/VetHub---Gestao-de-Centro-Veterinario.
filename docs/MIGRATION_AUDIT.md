# Auditoria da arquitetura atual do VetHub

> Snapshot analisado: branch `master`, commit `2510ca89a3265d3ebecdb3f1191aa1bc7f8f8f01`.
>
> Escopo: inspeção estática do repositório. Não foram consultados dados de produção, schema ativo do Supabase, secrets ou configurações privadas de infraestrutura. Este documento separa fatos observados de pontos que ainda exigem validação.

## 1. Resumo executivo

O VetHub atual é uma SPA React 18 + TypeScript + Vite 6. O cliente Supabase é uma dependência central para autenticação, perfil de usuário, CRUD, relatórios, funções RPC e atualização em tempo real. O frontend está publicado na Vercel.

O projeto já possui uma divisão útil entre páginas, componentes, contexto de autenticação, hooks, store Zustand e módulos de domínio em `src/core`. Essa separação permite substituir o adaptador de persistência gradualmente, sem reescrever toda a interface.

**Não existe, no snapshot analisado, um backend próprio executável, aplicativo desktop Electron, serviço local Windows ou banco SQLite.** As dependências `pg` e `postgres` estão declaradas, mas a inspeção dos módulos principais não encontrou uso delas.

## 2. Stack observada

| Camada | Tecnologia atual |
|---|---|
| UI | React 18, TypeScript |
| Build/dev | Vite 6 |
| Estilos | Tailwind CSS |
| Navegação | React Router DOM |
| Estado | Zustand |
| Animações | Framer Motion |
| Dados e autenticação | Supabase JS 2 |
| Hospedagem web | Vercel |
| Testes | Vitest, Testing Library |
| PDF | jsPDF e jspdf-autotable |

Scripts disponíveis: `dev`, `build`, `preview`, `lint`, `test`, `test:run` e `test:coverage`.

## 3. Mapa funcional e módulos de domínio

| Módulo | Implementação observada | Dados/serviços |
|---|---|---|
| Fila e chamadas | `core/engine.ts`, `store/queueStore.ts`, Recepção, Pronto Atendimento, Triagem | `pets`, `call_history` |
| TV e vídeos | Painéis de cães/gatos, `TvPanelLayout`, `VideoManager` | `pets`, `call_history`, `tv_videos`, `video_metadata` |
| Prontuário/EHR | `core/ehr.ts`, páginas de tutor/paciente | `owners`, `patients`, `consultas`, `vacinas`, `cirurgias`, `exames`, `agendamentos` |
| Estoque | `core/estoque.ts` | `medicamentos`, `estoque_movimentacoes`, RPC `increment_stock` |
| Financeiro | `core/financeiro.ts` | `servicos`, `faturas`, `fatura_itens`, `pagamentos` |
| Veterinários | `core/veterinarios.ts` | `veterinarios` |
| Administração | Company Selection/Dashboard/Users, Unit Management | `companies`, `units`, `user_profiles`, RPCs administrativas |
| Auditoria | `core/audit.ts`, página AuditLog | `audit_log` |

O inventário acima é derivado das chamadas presentes nos módulos de domínio e páginas administrativas. Não substitui a introspecção do banco ativo.

## 4. Dependência do Supabase

### 4.1 Cliente e configuração

`src/lib/supabase.ts` instancia `createClient` usando:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

A aplicação falha na inicialização se essas variáveis não estiverem presentes. A chave pública do cliente não deve ser tratada como mecanismo de autorização; a proteção real precisa estar no backend e no banco.

### 4.2 Auth e perfis

`src/context/AuthContext.tsx` utiliza:

- `auth.getSession()`
- `auth.onAuthStateChange()`
- `auth.signInWithPassword()`
- `auth.signUp()`
- `auth.resetPasswordForEmail()`
- `auth.signOut()`
- CRUD em `user_profiles`

O perfil contém papel, permissões, empresa, unidade e sinalizador de troca obrigatória de senha.

**Risco crítico de bootstrap:** `ensureProfile` consulta se existe qualquer perfil e, se não existir, atribui `role = 'admin'` ao primeiro usuário que fizer login. A promoção de administrador não deve depender de uma corrida de cadastro/login nem de uma consulta do cliente. Na arquitetura nova, o primeiro administrador deve ser provisionado por fluxo controlado, com segredo/convite de bootstrap de uso único ou ação administrativa autenticada.

### 4.3 Persistência e RPCs

As chamadas identificadas nos serviços incluem:

- Fila: `pets`, `call_history`, `user_profiles`, `tv_videos`, `video_metadata`.
- EHR: `owners`, `patients`, `consultas`, `vacinas`, `cirurgias`, `exames`, `agendamentos`.
- Estoque: `medicamentos`, `estoque_movimentacoes`; RPC `increment_stock`.
- Financeiro: `servicos`, `faturas`, `fatura_itens`, `pagamentos`.
- Veterinários: `veterinarios`.
- Administração: `companies`, `units`, `user_profiles`; RPCs `create_company_with_units`, `get_company_dashboard`, `sync_missing_profiles`, `admin_reset_user_password`, `create_unit`.
- Auditoria: `audit_log`.

As operações CRUD estão distribuídas entre módulos `core` e páginas administrativas. O passo de extração deverá consolidar contratos de repositório/API por domínio antes de trocar o cliente.

### 4.4 Storage

Na inspeção dos principais módulos de domínio e da árvore de arquivos não foi localizada chamada direta a `supabase.storage`. A documentação fala em upload de exames/documentos, mas não foi possível confirmar o mecanismo atual de anexos. É necessário localizar telas, dados e buckets no projeto Supabase antes de decidir o serviço de arquivos.

### 4.5 Realtime e polling

`src/hooks/useRealtimeQueue.ts` assina mudanças Postgres em `pets` e `call_history` e chama `queueStore.refresh()`.

Além disso, `src/App.tsx` executa refresh global a cada 5 segundos. `useStorageSync` escuta eventos `storage` e `storage-sync`, que sincronizam abas do navegador, não computadores diferentes.

Portanto, a sincronização atual **não é uma solução de LAN nem modo offline**. A Fila H precisa migrar para eventos do serviço local, com persistência de eventos, identificadores idempotentes, recuperação após reinício e temporizador de chamada no serviço.

## 5. Isolamento multiempresa e autorização

A documentação descreve `companyId`, `unitId` e RLS, mas o repositório não contém as migrations SQL citadas em `docs/DATABASE.md`. Não foi possível verificar as políticas reais, triggers, funções ou constraints do banco ativo.

Pontos de atenção encontrados na camada cliente:

1. `ProtectedRoute` verifica sessão e papel `admin`, mas isso é proteção de navegação, não autorização suficiente para uma API.
2. `AuthContext` carrega `companyId` e `unitId`, mas as consultas da fila em `core/engine.ts` filtram por espécie e unidade; o isolamento por empresa não aparece explicitamente em todas essas operações.
3. A documentação descreve atualização do próprio registro `user_profiles`. Se a política RLS ativa realmente permitir que o usuário atualize livremente o próprio perfil, campos como `role`, `company_id`, `unit_id` e `funcoes` podem ser um vetor de elevação de privilégio. Isso precisa ser confirmado no schema ativo; nunca confiar nesses campos enviados pelo cliente.
4. Rotas `/triagem`, `/painel-caes` e `/painel-gatos` são públicas. No modelo local, TV e quiosque precisam de identidade de dispositivo e escopo mínimo, sem acesso implícito a dados clínicos.
5. A documentação descreve o primeiro usuário como administrador automático. Esse fluxo deve ser removido na migração.

A API nova deverá resolver tenant, unidade, papel e permissões no servidor a cada operação. Toda tabela tenant-scoped deve ter chaves e constraints que impeçam referência cruzada entre empresas; testes negativos de isolamento devem ser obrigatórios.

## 6. Offline e armazenamento local

O código atual possui uma rotina `migrateLocalStorage()` que importa dados legados do navegador para a tabela `pets` uma única vez. Isso não constitui modo offline.

A store de fila carrega dados pela rede e retorna arrays vazios quando algumas consultas falham. Não existe uma camada de comandos pendentes, sincronização de conflitos ou armazenamento SQLite.

Proposta de transição:

- SQLite no PC principal para dados operacionais necessários à continuidade local.
- Clientes desktop mantêm cache local limitado; operações críticas são enviadas ao serviço local.
- Outbox transacional com UUID/idempotency key, sequência e estado de sincronização.
- Sincronização com backend central quando a internet voltar.
- Política explícita de conflito por domínio; nunca usar “última gravação vence” indiscriminadamente para prontuários, estoque e financeiro.
- Criptografia, backup automatizado, restauração testada e auditoria.
- Delimitar o primeiro conjunto offline: Fila H, chamadas, triagem local e consultas operacionais estritamente necessárias. Os demais módulos podem continuar online na primeira fase.

## 7. Arquitetura-alvo proposta

```
VetHub Admin (web)
        |
        v
Backend VHI Labs (API autenticada) ---- PostgreSQL central
        ^
        | sincronização segura de saída
        |
Local Bridge (PC principal Windows)
   | SQLite + outbox + event log
   |
   +---- WebSocket/LAN ---- Desktop Recepção
   +---- WebSocket/LAN ---- Desktop Consultório
   +---- WebSocket/LAN ---- TV / Painel
```

- Desktop Windows: Electron é uma opção compatível com o reaproveitamento do React atual; validar tamanho, atualização, assinatura e ciclo de vida antes de fixar a escolha.
- Local Bridge: serviço Windows separado da janela do aplicativo, inicialização automática, health check, logs, backup e recuperação.
- TV: consumidor local somente leitura, pareado e autorizado para a unidade/canal.
- Backend central: contas, tenants, licenças, planos, módulos, configuração, sincronização, suporte e auditoria central.
- Personalização por clínica: configuração/branding/feature flags no mesmo produto multi-tenant, sem manter forks ou binários por cliente.

## 8. Plano de migração incremental

1. **Descoberta e contrato:** exportar schema ativo, policies, functions, triggers, buckets e amostras anonimizadas; inventariar fluxos por módulo.
2. **Testes de caracterização:** cobrir permissões, regras de negócio e fluxos existentes antes de mover persistência.
3. **Backend próprio:** criar autenticação, autorização, API e PostgreSQL central; importar schema e validar isolamento.
4. **Adaptadores de dados:** substituir chamadas Supabase por contratos por domínio, módulo a módulo.
5. **Local Bridge + SQLite:** iniciar por Fila H e operações mínimas; adicionar outbox e reconciliação.
6. **Desktop:** empacotar a UI React e distribuir atualizações de forma controlada.
7. **Piloto:** clínica de teste, operação online/offline, queda de energia, reinício, perda de rede, backup/restore e concorrência entre PCs.
8. **Corte gradual:** comparar contagens/checksums e comportamento; manter rollback. Só desligar Supabase após aceite explícito e evidências de paridade.

## 9. Bloqueios e perguntas técnicas que dependem do ambiente

- Export do schema e das policies reais do Supabase.
- Lista de buckets e confirmação do fluxo de anexos/exames.
- Funções RPC, triggers, extensões e jobs existentes.
- Volume de dados por tabela e tamanho/volume de anexos.
- Regras de retenção, auditoria, LGPD e requisitos de backup.
- Política de operação quando o PC principal falhar; definir procedimento de recuperação ou failover.
- Definir quais ações de prontuário/consulta precisam ser offline no primeiro release.

## 10. Conclusão

A interface atual é reaproveitável; a maior mudança necessária está na fronteira de dados, autenticação, sincronização e execução local. A migração deve começar pela extração de contratos e testes, não pela remoção imediata do Supabase nem pela instalação do Electron sobre a estrutura atual.

Nenhum dado de produção foi alterado e nenhum serviço foi desligado durante esta auditoria.
