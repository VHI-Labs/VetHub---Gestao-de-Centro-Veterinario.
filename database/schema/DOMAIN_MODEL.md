# Modelo lógico inicial — VetHub

> Status: proposta arquitetural para revisão. Não é schema SQL aprovado e não deve ser aplicado em produção.
>
> Base: auditoria estática do código atual, contratos TypeScript e documentação legada. O banco Supabase ativo não foi inspecionado; campos, constraints e relacionamentos históricos ainda precisam ser confirmados.

## 1. Princípios do modelo

1. **Multi-tenant real por pessoa jurídica:** cada pessoa jurídica contratante constitui um tenant independente, identificada juridicamente pelo CNPJ raiz e seus dados cadastrais. O backend deriva o tenant do contexto autenticado; nunca confia em `tenant_id` enviado livremente pelo cliente.
2. **Unidade como escopo operacional:** registros de atendimento e operação carregam `unit_id`. Cadastros-base compartilhados pela empresa, como tutores e pacientes, pertencem ao `tenant_id` e não ficam presos à unidade onde foram criados.
3. **Integridade entre tenants:** referências entre tabelas tenant-scoped usam chaves estrangeiras compostas (`tenant_id, id`) ou mecanismo equivalente para impedir que um registro de uma clínica aponte para outro tenant.
4. **Identidade não é associação:** uma pessoa/conta pode ter vínculos em mais de uma clínica. Papel e permissões pertencem ao vínculo, não ao usuário global.
5. **Autorização no servidor:** papel, permissões, tenant, unidade e estado da licença são verificados na API em cada operação. A UI apenas apresenta affordances.
6. **Histórico clínico e financeiro:** alterações relevantes devem ser rastreáveis; não apagar registros clínicos/financeiros por cascata.
7. **Offline primeiro para o escopo definido:** o serviço local mantém cópias operacionais e eventos necessários à Fila H. O banco local não vira autoridade global para contas, licenças ou faturamento SaaS.
8. **Dados sensíveis mínimos:** TV e dispositivos de chamada recebem somente os campos necessários à exibição; não expor nome completo do tutor, telefone, CPF ou conteúdo clínico.

## 2. Contexto de tenant e acesso

### Entidades de plataforma

| Entidade | Finalidade | Campos conceituais |
|---|---|---|
| `tenants` | Pessoa jurídica/empresa cliente, identificada pelo CNPJ raiz e dados cadastrais | id, razão social, nome de exibição, CNPJ normalizado, slug, status, timezone, created_at, updated_at |
| `tenant_settings` | Preferências e branding da clínica | tenant_id, settings JSON validado, versão |
| `units` | Unidades/filiais da clínica | id, tenant_id, nome, slug, endereço, telefone, status, settings |
| `users` | Identidade global de login | id, email normalizado, nome, status, timestamps |
| `tenant_memberships` | Associação de usuário a clínica | id, tenant_id, user_id, status, convite, timestamps |
| `roles` | Papéis configuráveis ou de sistema | id, tenant_id opcional, code, nome, descrição |
| `permissions` | Catálogo de permissões estáveis | code, descrição |
| `role_permissions` | Permissões associadas a papéis | role_id, permission_code |
| `membership_roles` | Papéis de um vínculo | membership_id, role_id |
| `unit_memberships` | Escopo de unidades do vínculo | membership_id, unit_id |
| `user_sessions` | Sessões e revogação | id, user_id, issued_at, expires_at, revoked_at, device_id opcional |

**Decisão proposta:** não manter `role`, `funcoes`, `company_id` e `unit_id` como atributos livremente editáveis do perfil. O perfil global não concede acesso por si só. Um membership ativo + papel + escopo de unidade determina o acesso.

### Administração VHI Labs

| Entidade | Finalidade |
|---|---|
| `plans` | Planos comerciais e limites |
| `licenses` | Licença de um tenant, estado, vigência e plano |
| `license_entitlements` | Módulos e limites habilitados por licença |
| `tenant_modules` | Configuração efetiva dos módulos por tenant |
| `platform_admins` | Operadores internos VHI Labs, separados dos usuários das clínicas |
| `support_access_grants` | Acesso de suporte temporário, consentido, escopado e auditado |

A licença controla disponibilidade comercial, mas não substitui autorização por usuário. Suspender uma licença não deve apagar dados clínicos nem bloquear exportação/obrigações legais.

## 3. Dispositivos e serviço local

| Entidade | Finalidade | Regras |
|---|---|---|
| `devices` | Computador desktop, TV ou dispositivo autorizado | tenant_id, unit_id, tipo, nome, status, última atividade |
| `device_credentials` | Credencial individual revogável | hash da credencial, escopos, criada_em, expira_em, revogada_em |
| `pairing_requests` | Pareamento temporário | código/token de uso único armazenado como hash, expiração, solicitante, estado |
| `local_bridges` | Instalação do serviço local por unidade | device_id, versão, estado, último heartbeat |
| `device_events` | Auditoria de ações relevantes do dispositivo | tenant_id, unit_id, device_id, tipo, timestamp, metadados mínimos |

- Cada dispositivo tem identidade própria; endereço IP, hostname ou URL não são credenciais.
- TV tem escopo somente leitura para fila/canal autorizado.
- Credenciais devem ser armazenadas como hash, com revogação e rotação.
- O pareamento exige aprovação de membro autorizado da clínica.
- O Local Bridge mantém segredo próprio e conexão de saída autenticada com a plataforma central.

## 4. Domínio operacional da clínica

### Tutores e pacientes

| Entidade | Finalidade | Relações |
|---|---|---|
| `owners` | Tutor/responsável | pertence ao tenant; cadastro compartilhado entre unidades da mesma empresa |
| `patients` | Animal/paciente | pertence ao tenant; cadastro compartilhado entre unidades da mesma empresa |
| `patient_identifiers` | Microchip e outros identificadores | patient_id, tipo, valor normalizado; unicidade por tenant quando aplicável |
| `patient_attachments` | Fotos vinculadas ao paciente/prontuário; vídeos não são permitidos | patient_id, storage_key, tipo de imagem, tamanho, checksum, autor |

**Regra confirmada de compartilhamento:** tutores, pacientes e seus dados cadastrais são compartilhados entre todas as unidades vinculadas ao mesmo `tenant_id` (a mesma empresa). Não existe compartilhamento automático entre tenants diferentes, mesmo que pertençam à mesma plataforma VetHub. A unidade onde o cadastro foi criado pode ser mantida como metadado de origem, mas não limita a existência nem a identificação do tutor/paciente nas demais unidades da empresa.

O histórico clínico é longitudinal no nível do tenant: profissionais autorizados a atender na unidade atual podem consultar o histórico necessário do paciente registrado em outra unidade da mesma empresa, respeitando suas permissões clínicas. Consultas, agendamentos, vacinas, cirurgias, exames e demais eventos assistenciais mantêm o `unit_id` da unidade onde ocorreram. O acesso entre unidades deve ser validado no backend pelo membership, pelas unidades autorizadas e pelas permissões; compartilhar o cadastro não significa conceder acesso a outra empresa nem ignorar RBAC.

CPF, microchip e outros identificadores devem ter regras de normalização, acesso restrito e índices com escopo tenant. Não assumir que CPF é obrigatório ou globalmente único para todos os tutores.

### Atendimento e prontuário

| Entidade | Finalidade | Relações |
|---|---|---|
| `appointments` | Agendamentos | patient_id, owner_id opcional, unit_id, profissional, início/fim, status |
| `consultations` | Consulta/atendimento clínico | patient_id, appointment_id opcional, veterinarian_id, unit_id |
| `consultation_notes` | Evoluções e conteúdo clínico | consultation_id, autor, conteúdo, versão |
| `vaccinations` | Vacinas aplicadas | patient_id, profissional, unidade, datas e lote |
| `surgeries` | Procedimentos cirúrgicos | patient_id, consulta opcional, profissional, unidade, data |
| `exams` | Exames e resultados | patient_id, consulta opcional, unidade, solicitante, datas |
| `veterinarians` | Cadastro profissional por clínica | tenant_id, registro CRMV, especialidade, status |
| `consultation_veterinarians` | Profissionais participantes | consultation_id, veterinarian_id, papel |

O modelo não deve guardar prontuário inteiro em um único JSON. Notas e anexos devem ter autoria, timestamps e trilha de alterações. A política de correção de registros clínicos precisa ser definida antes da implementação.

### Fila H e chamadas

| Entidade | Finalidade | Relações |
|---|---|---|
| `queue_entries` | Entrada de paciente na fila | patient_id opcional, unit_id, ticket, espécie, tipo, prioridade, estado |
| `queue_calls` | Cada solicitação/chamada | queue_entry_id, destino/canal, solicitante, requested_at, display_after, displayed_at, estado, idempotency_key |
| `queue_call_events` | Histórico imutável de eventos | call_id, event_type, occurred_at, actor/device, payload mínimo |
| `queue_channels` | Painéis/canais por unidade | unit_id, nome, espécie/filtro, status |
| `tv_playlists` | Playlist de mídia por canal | channel_id, item, ordem, configuração |

Regras essenciais:
- A chamada é criada pelo serviço local e recebe UUID/idempotency key.
- O servidor local persiste a solicitação antes de confirmar ao operador.
- `display_after` é calculado pelo serviço local e não pode ser antecipado pelo cliente; respeitar o atraso mínimo de 8 segundos definido pelo produto.
- Estados e transições são validados no serviço: não aceitar transições arbitrárias do cliente.
- Reconexão/restart recupera chamadas pendentes sem duplicar chamadas já publicadas.
- A TV recebe apenas ticket, destino e dados de apresentação necessários.
- O histórico de chamadas é append-only; correções devem gerar evento compensatório.

### Estoque

| Entidade | Finalidade |
|---|---|
| `inventory_catalog_items` | Catálogo de medicamentos e materiais compartilhado dentro do tenant |
| `inventory_locations` | Unidades e, quando necessário, setores/locais físicos de armazenamento |
| `inventory_lots` | Lotes, validade e rastreabilidade, vinculados ao item e à localização |
| `inventory_balances` | Saldo por item, lote e localização; projeção transacional das movimentações |
| `inventory_movements` | Entradas, saídas, ajustes, perdas e transferências |
| `inventory_reservations` | Reserva de quantidade para atendimento, se necessária |

**Regra confirmada de estoque:** a gestão pode apresentar um saldo consolidado para toda a empresa, mas cada quantidade deve permanecer explicitamente atribuída à unidade e à localização física onde está armazenada. O saldo consolidado nunca substitui a discriminação por unidade/local.

- O catálogo de itens é compartilhado entre unidades do mesmo tenant; não há compartilhamento automático entre tenants.
- Cada saldo pertence a uma localização. A localização deve identificar, no mínimo, a unidade; setores, salas, farmácia ou depósitos podem ser detalhados quando o produto precisar desse nível de controle.
- A consulta consolidada deve permitir visualizar o total da empresa e a composição por unidade/localização.
- Consumo e baixa ocorrem sobre o saldo da localização de origem; não se pode consumir implicitamente o saldo de outra unidade.
- Transferências são operações explícitas, com origem, destino, item/lote, quantidade, responsável, timestamps e estados necessários para rastrear envio e recebimento. A movimentação deve manter a trilha completa.
- Ajustes, perdas, vencimentos e inventários devem gerar movimentos auditáveis, nunca alteração silenciosa de saldo.
- A disponibilidade para atendimento deve considerar a localização selecionada e as regras de reserva; o total consolidado não significa que o item esteja disponível na unidade solicitante.

Saldo não deve ser alterado por incremento enviado pelo frontend. A operação transacional registra movimento e atualiza/projeta saldo no backend, com idempotência, bloqueio concorrente e integridade tenant-aware.

### Financeiro

| Entidade | Finalidade |
|---|---|
| `services` | Catálogo de serviços |
| `invoices` | Faturas/contas |
| `invoice_items` | Itens e valores congelados no momento da cobrança |
| `payments` | Recebimentos |
| `payment_reversals` | Estornos/cancelamentos rastreáveis |
| `cash_sessions` | Abertura/fechamento de caixa, se confirmado pelo fluxo atual |

Valores monetários em PostgreSQL devem usar `numeric`, nunca `float`. Pagamento e atualização do saldo/status da fatura devem ocorrer na mesma transação. Não apagar pagamentos; estornar com registro próprio.

## 5. Auditoria, sincronização e suporte

| Entidade | Finalidade |
|---|---|
| `audit_events` | Auditoria de ações sensíveis e administrativas |
| `sync_devices` | Cursor/estado de sincronização de cada instalação |
| `sync_batches` | Lotes de sincronização enviados/recebidos |
| `sync_conflicts` | Conflitos que exigem resolução explícita |
| `outbox_events` | Eventos locais pendentes de envio (SQLite) |
| `inbox_events` | Eventos centrais já processados para idempotência |
| `file_objects` | Metadados de anexos e objetos no storage |

O log de auditoria deve registrar ator, tenant, unidade, dispositivo, ação, entidade, identificador, timestamp e correlação. Evitar copiar prontuário, tokens ou dados pessoais completos para logs. A outbox/inbox local faz parte do Local Bridge e não deve ser confundida com tabelas de negócio centrais.

## 6. Relações principais (visão simplificada)

```mermaid
erDiagram
  TENANTS ||--o{ UNITS : possui
  USERS ||--o{ TENANT_MEMBERSHIPS : participa
  TENANTS ||--o{ TENANT_MEMBERSHIPS : autoriza
  TENANT_MEMBERSHIPS ||--o{ MEMBERSHIP_ROLES : recebe
  ROLES ||--o{ MEMBERSHIP_ROLES : atribuido
  TENANT_MEMBERSHIPS ||--o{ UNIT_MEMBERSHIPS : escopo
  UNITS ||--o{ UNIT_MEMBERSHIPS : permite
  TENANTS ||--o{ OWNERS : cadastra
  TENANTS ||--o{ PATIENTS : cadastra
  OWNERS ||--o{ PATIENTS : responsavel
  PATIENTS ||--o{ CONSULTATIONS : recebe
  PATIENTS ||--o{ APPOINTMENTS : agenda
  PATIENTS ||--o{ QUEUE_ENTRIES : entra
  QUEUE_ENTRIES ||--o{ QUEUE_CALLS : recebe
  QUEUE_CALLS ||--o{ QUEUE_CALL_EVENTS : registra
  UNITS ||--o{ DEVICES : autoriza
  TENANTS ||--o{ LICENSES : contrata
```

O diagrama é conceitual; as FKs compostas e cardinalidades opcionais serão detalhadas no schema físico.

## 7. Convenções físicas propostas

- PostgreSQL: UUID para IDs de entidades centrais; timestamps `timestamptz`; dinheiro `numeric(14,2)`; quantidades com precisão definida pelo item.
- Tabelas tenant-scoped: `tenant_id NOT NULL`, e `unit_id NOT NULL` quando o domínio exigir unidade.
- Índices iniciados por `tenant_id` e, quando aplicável, `unit_id` + colunas de busca/ordenação.
- Constraints `UNIQUE (tenant_id, id)` para suportar FKs compostas e integridade tenant-aware.
- `created_at`, `updated_at`, `created_by`, `updated_by` em entidades mutáveis relevantes.
- Exclusão lógica/arquivamento para cadastros; retenção e anonimização conforme política legal. Não usar cascata destrutiva em prontuários, pagamentos ou auditoria.
- Enums do banco somente para estados realmente estáveis; catálogos configuráveis ficam em tabelas.
- JSONB apenas para configurações versionadas e extensões flexíveis, não como substituto de relações ou colunas consultáveis.

## 8. Mapeamento legado → modelo proposto

| Legado observado | Destino proposto | Observação |
|---|---|---|
| `companies` | `tenants` | Renomear conceito para tenant no domínio técnico |
| `units` | `units` | Passa a ter constraints tenant-aware |
| `user_profiles` | `users` + `tenant_memberships` + papéis/escopos | Separar identidade e autorização |
| `owners` | `owners` | Adicionar tenant_id e relações explícitas |
| `patients` | `patients` | Adicionar tenant_id; owner FK tenant-aware |
| `consultas` | `consultations` | Separar participantes e notas se necessário |
| `vacinas` | `vaccinations` | Adicionar autoria/tenant/unidade |
| `cirurgias` | `surgeries` | Adicionar autoria/tenant/unidade |
| `exames` | `exams` + `file_objects` | Confirmar storage/anexos atuais |
| `agendamentos` | `appointments` | Definir profissional como FK, não texto livre |
| `veterinarios` | `veterinarians` | CRMV e escopo tenant |
| `pets` | `queue_entries` + referência a `patients` opcional | Fila não deve duplicar cadastro clínico |
| `call_history` | `queue_calls` + `queue_call_events` | Histórico append-only e idempotente |
| `tv_videos`, `video_metadata` | `tv_playlists` e itens | Escopo por canal/unidade |
| `medicamentos` | `inventory_items` | Definir catálogo compartilhado vs estoque por unidade |
| `estoque_movimentacoes` | `inventory_movements` | Transação auditável |
| `servicos` | `services` | Preço pode variar por unidade |
| `faturas`, `fatura_itens` | `invoices`, `invoice_items` | Valores congelados e constraints |
| `pagamentos` | `payments` | Estornos separados |
| `audit_log` | `audit_events` | Minimização de dados sensíveis |

## 9. Decisões que precisam de confirmação antes do SQL

1. **Tenant — RESOLVIDO:** cada pessoa jurídica é um tenant independente. Estabelecimentos/filiais da mesma pessoa jurídica (inclusive quando possuem números completos de CNPJ distintos, mas compartilham a mesma raiz) pertencem ao mesmo tenant; pessoas jurídicas distintas não são agrupadas automaticamente, mesmo sob o mesmo grupo econômico ou marca. Ver seção 14.
2. **Usuários — RESOLVIDO:** uma identidade VetHub pode ter memberships independentes em várias clínicas; cada clínica precisa convidar/aprovar o profissional explicitamente. Papéis, permissões e unidades são próprios de cada membership. O vínculo em uma clínica não concede acesso a outra. Ver seção 11.
3. **Unidade — RESOLVIDO:** tutores, pacientes e histórico clínico são compartilhados entre unidades do mesmo tenant/empresa. Eventos assistenciais preservam a unidade de origem; o acesso é validado por membership, escopo de unidade e permissões. Não há compartilhamento entre tenants.
4. **Fila — RESOLVIDO:** a recepção pode registrar atendimento avulso sem cadastro permanente de tutor/paciente; o vínculo e a complementação cadastral são opcionais e podem ocorrer depois. Ver seção 13.
5. **Estoque — RESOLVIDO:** catálogo compartilhado dentro do tenant e gestão consolidada, mantendo cada quantidade explicitamente vinculada à unidade/localização física. A visão geral pode somar saldos, mas deve discriminar onde cada item está. Transferências entre unidades são explícitas e auditáveis. Ver seção 15.
6. **Financeiro — RESOLVIDO:** cada unidade possui seu próprio caixa e movimentações; a administração pode consultar relatórios consolidados da empresa conforme permissões. Faturas aceitam pagamentos parciais e múltiplas formas de pagamento; estornos preservam o lançamento original. Ver seção 16.
7. **Anexos — PARCIALMENTE RESOLVIDO:** fotos são permitidas em prontuários e atendimentos; vídeos não são permitidos. Formatos documentais adicionais (por exemplo, PDF de exames/laudos), limites de tamanho, armazenamento e retenção ainda precisam ser definidos.
8. **Auditoria clínica — RESOLVIDO:** alterações em informações clínicas não apagam nem sobrescrevem o histórico; preservar versão anterior, autor, data/hora e motivo da correção. Ver seção 18.
9. **Offline:** além da Fila H, quais operações exatas de triagem e consulta precisam ser graváveis sem internet no primeiro release?
10. **Dispositivos:** uma unidade pode ter mais de um Local Bridge com failover ou haverá um principal por unidade?

## 10. Próximo passo técnico

Validar as decisões acima com o produto e revisar os fluxos de tela/serviço que ainda não foram mapeados. Depois:
1. fechar o modelo relacional e o dicionário de dados;
2. definir autenticação/sessões e matriz de autorização;
3. desenhar o schema físico com FKs compostas, constraints e índices;
4. escrever a migration `0001` em ambiente descartável;
5. criar testes de isolamento cross-tenant, unidade, concorrência e operações offline;
6. somente então conectar backend e Local Bridge.


## 11. Regra confirmada: identidade profissional e múltiplas clínicas

Decisão de produto confirmada:

- O profissional terá uma identidade VetHub única, com endereço de login no domínio `@vethub` (o provisionamento e a entrega/recuperação dessa conta serão definidos no módulo de identidade).
- A mesma identidade pode ter memberships ativos em várias clínicas e alternar o contexto da clínica dentro do aplicativo.
- **A contratação/vínculo em uma clínica não concede acesso a nenhuma outra clínica.** Cada clínica precisa convidar, cadastrar ou aprovar explicitamente o profissional em seu próprio tenant.
- Cada membership é independente: status (convite, ativo, suspenso, encerrado), papéis, permissões e unidades autorizadas são próprios daquele tenant.
- Ao alternar de clínica, o backend emite/valida o contexto do tenant escolhido e revalida membership, papel, escopo de unidade e licença. Não basta trocar um identificador no frontend.
- Encerrar o vínculo em uma clínica revoga somente o membership e as sessões/contextos relacionados àquela clínica; não remove automaticamente os vínculos legítimos do profissional em outras clínicas.
- O domínio do e-mail `@vethub` identifica uma conta gerenciada pela plataforma, **não é prova de contratação nem regra de autorização**. Nem mesmo uma conta criada pela VHI Labs recebe acesso a uma clínica sem membership explícito.
- A consulta de clínicas disponíveis no seletor deve retornar somente tenants nos quais o usuário possua membership ativo. Convites pendentes podem aparecer separadamente como convites a aceitar, sem conceder acesso até a aceitação/aprovação exigida pela política da clínica.

### Fluxo de entrada em uma clínica

1. Um administrador autorizado da clínica convida/cadastra o profissional usando a identidade VetHub.
2. O backend cria um membership pendente associado exclusivamente àquele tenant.
3. O convite é aceito e/ou aprovado conforme a política configurada.
4. O administrador atribui papel e escopo de unidade.
5. O membership passa a ativo; somente então a clínica aparece como contexto acessível.
6. Remoção, suspensão ou encerramento revoga o acesso daquele tenant e é registrado em auditoria.

### Requisitos de segurança

- Não inferir membership por domínio de e-mail, nome, CRMV, vínculo em outra clínica ou convite enviado.
- Não aceitar `tenant_id`, `membership_id`, `role_id` ou `unit_id` como autorização sem validação server-side.
- Testar explicitamente que usuário ativo na Clínica A recebe `403` ao tentar acessar dados da Clínica B sem membership, inclusive manipulando IDs e chamadas diretas à API.
- Testar que revogar o membership na Clínica A não afeta o acesso válido à Clínica B.
- Registrar ator, clínica, membership e motivo em convites, aprovações, mudanças de papel e desligamentos.


## 12. Regra confirmada: compartilhamento de tutores, pacientes e histórico entre unidades

Decisão de produto confirmada:

- Tutores e pacientes pertencem ao tenant (empresa/clínica), não à unidade individual.
- Todas as unidades vinculadas ao mesmo tenant compartilham o cadastro-base de tutores e pacientes. Um paciente cadastrado ou atendido na Unidade A pode ser localizado e atendido na Unidade B da mesma empresa sem duplicar sua identidade.
- O histórico clínico é longitudinal dentro do tenant. Profissionais autorizados na unidade em que estão atuando podem consultar o histórico necessário do paciente produzido em outras unidades, sujeito às permissões clínicas e regras de acesso.
- Consultas, agendamentos, vacinas, cirurgias, exames, prescrições e demais eventos assistenciais preservam o `unit_id` da unidade em que foram realizados. Compartilhar o prontuário não apaga a origem de cada atendimento.
- **Não existe compartilhamento entre empresas/tenants diferentes.** Coincidência de CPF, microchip, nome, e-mail, profissional contratado ou uso da plataforma VetHub não cria vínculo nem autoriza consulta cruzada.
- O backend deve validar tenant, membership ativo, escopo de unidade e permissões em toda leitura e escrita. A interface não pode ser a única barreira de isolamento.

### Implicações para o schema físico

- `owners` e `patients` terão `tenant_id NOT NULL`; não terão `unit_id` obrigatório como chave de propriedade.
- Se for útil para auditoria, `created_at_unit_id` ou campo equivalente poderá registrar a unidade de origem do cadastro, sem transformar essa unidade em proprietária exclusiva.
- Tabelas de eventos clínicos e operacionais terão `tenant_id` e `unit_id` obrigatórios quando a unidade de realização for conhecida.
- Relacionamentos entre tutor, paciente e eventos clínicos usarão FKs tenant-aware, impedindo referências a registros de outra empresa.
- Índices de busca por CPF, microchip, nome e outros identificadores sempre terão escopo de tenant; nunca realizar deduplicação global entre empresas.
- Testes obrigatórios: paciente da Unidade A é encontrado e seu histórico permitido é consultável na Unidade B do mesmo tenant; o mesmo paciente/identificador não pode ser consultado por usuário de outro tenant; membership sem escopo/permissão suficiente não ganha acesso apenas por compartilhar o tenant.


## 13. Regra confirmada: atendimento avulso e cadastro opcional

Decisão de produto confirmada:

- A recepção pode inserir um animal na Fila H e iniciar um atendimento sem exigir cadastro completo de tutor ou paciente.
- O fluxo deve distinguir **registro operacional do atendimento** de **cadastro permanente**. Criar uma entrada na fila ou uma consulta avulsa não cria automaticamente um tutor/cliente fixo.
- A entrada avulsa deve guardar somente os dados mínimos necessários à operação, definidos por fluxo (por exemplo, identificação temporária do animal, espécie, motivo/observação operacional e unidade). Não exigir CPF, e-mail ou cadastro completo do responsável para chamar o atendimento.
- O vínculo com um tutor e/ou paciente já cadastrado é opcional. Se não houver cadastro, a equipe pode continuar o atendimento sem criá-lo.
- A equipe pode completar os dados ou associar o atendimento a cadastros existentes posteriormente, desde que a associação seja validada e auditada.
- Se o tutor desejar e a clínica precisar, um registro avulso poderá ser convertido em cadastro permanente, preservando a origem e o histórico do atendimento e evitando duplicidades.
- Registros avulsos continuam sujeitos às regras de privacidade, retenção, auditoria e acesso clínico. “Não criar cliente fixo” não significa descartar o registro do atendimento.
- O modelo físico deverá separar a identidade persistente do paciente/tutor da ocorrência operacional: `queue_entries.patient_id` e a referência ao tutor podem ser nulos; a entrada deve manter um identificador/descrição temporária suficiente para o fluxo. Consultas clínicas formais devem ter política própria para dados mínimos e posterior vinculação, sem inventar paciente permanente automaticamente.
- A TV e os dispositivos de chamada continuam recebendo apenas os dados mínimos de exibição, nunca dados pessoais ou clínicos desnecessários.

### Evolução futura: aplicativo do tutor

A arquitetura deve permitir, sem incluir isso no escopo inicial do Desktop:

- um aplicativo/portal do tutor autenticado;
- consulta às informações autorizadas do próprio animal, incluindo histórico e vacinas;
- solicitação e/ou agendamento de consultas, conforme regras da clínica;
- vínculo seguro entre a identidade do tutor e seus pacientes, com validação pela clínica quando necessário.

O app do tutor será uma evolução futura e não deve ser pré-requisito para a Fila H, para o cadastro avulso ou para o funcionamento offline da clínica.


## 14. Regra confirmada: isolamento entre CNPJs e grupos econômicos

Decisão de produto confirmada:

- **Cada pessoa jurídica contratante corresponde a um tenant independente no VetHub.** A identificação deve considerar o CNPJ raiz e a documentação cadastral, não apenas o número completo do estabelecimento.
- Estabelecimentos e filiais da mesma pessoa jurídica podem ser cadastrados como `units` dentro do mesmo tenant, mesmo quando possuem números completos de CNPJ diferentes por serem estabelecimentos da mesma raiz. A classificação deve ser confirmada pela documentação cadastral.
- Pessoas jurídicas distintas permanecem em tenants separados, ainda que pertençam ao mesmo grupo econômico ou compartilhem marca; números completos de CNPJ diferentes de matriz/filial da mesma pessoa jurídica, por si só, não criam tenants distintos, mesmo quando compartilham sócios, administração, endereço, marca, nome fantasia, grupo econômico ou controle societário.
- Não compartilhar automaticamente tutores, responsáveis, pacientes, prontuários, consultas, anexos, fila, dados financeiros ou quaisquer dados operacionais entre tenants de CNPJs diferentes.
- A existência de um grupo econômico não cria associação, autorização ou acesso no sistema.
- Uma pessoa/profissional pode ter identidade global VetHub, mas precisa de membership explícito, independente e ativo em cada tenant ao qual terá acesso. Vínculo em uma empresa não concede acesso às demais.
- O painel administrativo da VHI Labs pode manter os dados comerciais necessários para gerir cada contrato/licença, mas essa relação administrativa não concede acesso aos dados clínicos ou operacionais locais da empresa.
- Não implementar agora compartilhamento, federação de prontuários ou tenant-group com acesso transversal.

### Possível evolução futura

Uma integração entre empresas/CNPJs poderá ser discutida posteriormente, somente se os próprios clientes optarem por ela e após análise jurídica, contratual, de proteção de dados e de segurança. Essa possibilidade futura não altera o padrão atual nem deve ser antecipada no schema ou na autorização.

Qualquer proposta futura deverá definir separadamente:
- quais pessoas jurídicas participam e quem tem autoridade para aprovar;
- quais categorias de dados podem ser compartilhadas e para quais finalidades;
- papéis e responsabilidades dos agentes de tratamento;
- base legal, transparência, direitos dos titulares e instrumentos contratuais;
- consentimentos ou outras autorizações quando juridicamente aplicáveis;
- escopo mínimo, controle de acesso, auditoria, retenção e revogação;
- comportamento quando uma empresa deixa o grupo ou encerra a integração.

A opção de integração não pode ser inferida de CNPJ, sócios, marca, domínio de e-mail, endereço ou cadastro comercial.

### Implicações para o schema e testes

- `tenants` deve manter identificação jurídica normalizada da pessoa jurídica (incluindo CNPJ raiz e dados cadastrais necessários). Estabelecimentos com CNPJ completo próprio devem ser registrados como unidades/estabelecimentos vinculados à mesma pessoa jurídica quando a documentação confirmar essa relação; não impor unicidade global do CNPJ completo de cada estabelecimento como se fosse sempre uma pessoa jurídica distinta.
- Não criar uma entidade `corporate_groups` com permissões transversais nesta fase.
- FKs, índices de busca e constraints de dados de negócio permanecem sempre escopados por `tenant_id`.
- A administração comercial central pode relacionar contratos e licenças a registros de tenant, sem expor os dados locais da clínica.
- Testes obrigatórios: dois tenants com CNPJs diferentes não compartilham tutores, pacientes, prontuários, anexos ou dados operacionais; coincidência de CPF, microchip, sócio, profissional ou marca não permite consulta cruzada; membership ativo no tenant A não permite acesso ao tenant B; unidades do mesmo tenant continuam compartilhando os cadastros-base conforme as permissões já definidas.
- Não executar deduplicação global entre CNPJs nem oferecer busca transversal de pacientes/tutores entre tenants.


## 15. Regra confirmada: estoque consolidado com localização explícita

Decisão de produto confirmada:

- O catálogo de medicamentos e materiais é compartilhado entre as unidades do mesmo tenant.
- A gestão pode apresentar o estoque consolidado da empresa, mas **todo saldo deve identificar explicitamente a unidade e a localização física onde o item está**.
- A visão consolidada deve permitir abrir a composição do saldo por unidade e localização; nunca ocultar a distribuição física.
- O saldo disponível para consumo pertence à localização selecionada. Não se pode baixar implicitamente quantidade armazenada em outra unidade.
- Transferências entre unidades devem ser operações explícitas e auditáveis, identificando origem, destino, item, lote quando aplicável, quantidade, responsáveis e horários.
- Setores, salas, farmácia e depósitos podem ser representados como localizações subordinadas à unidade quando esse nível de detalhe for necessário.
- Catálogo e saldos não são compartilhados entre tenants diferentes.

### Implicações para o schema e testes

- Separar o catálogo de itens (`inventory_catalog_items`) das localizações físicas (`inventory_locations`), saldos (`inventory_balances`), lotes (`inventory_lots`) e movimentos (`inventory_movements`).
- Cada saldo deve ser escopado por tenant e localização, com referência ao item e, quando aplicável, ao lote.
- Transferências devem gerar movimentos vinculados e preservar a trilha de origem/destino; não devem ser implementadas como simples edição de duas quantidades no frontend.
- Testes obrigatórios: a visão consolidada soma corretamente os saldos; a composição por unidade/localização permanece visível; uma unidade não consome estoque de outra sem transferência/autorização; transferências concorrentes não duplicam nem perdem quantidades; nenhum saldo pode ser referenciado por outro tenant.


## 16. Regra confirmada: caixa por unidade e visão financeira consolidada

Decisão de produto confirmada:

- Cada unidade mantém seu próprio caixa, com abertura, movimentações e fechamento independentes.
- A administração autorizada pode consultar relatórios financeiros consolidados do tenant, mantendo a possibilidade de detalhar os valores por unidade.
- Cada fatura, item, pagamento, estorno e movimentação de caixa deve preservar o tenant e a unidade de origem/responsabilidade. Um relatório consolidado não altera essa propriedade.
- Uma fatura pode receber pagamentos parciais e múltiplos pagamentos, inclusive com formas de pagamento diferentes, até sua quitação ou tratamento explícito de saldo pendente.
- Cada pagamento deve registrar valor, forma, data/hora, responsável, unidade e referência à fatura. Dividir um recebimento entre formas diferentes deve produzir registros rastreáveis, sem perder a composição.
- Estornos e cancelamentos devem ser lançamentos próprios vinculados ao pagamento original; nunca apagar ou sobrescrever silenciosamente o pagamento realizado.
- Abertura e fechamento de caixa devem registrar responsável, horários, valores de abertura, totais por forma de pagamento, ajustes justificados e valor contado no fechamento.
- Permissões definem quem pode operar o caixa de uma unidade e quem pode consultar relatórios de outras unidades ou consolidados.
- Não há consolidação ou compartilhamento financeiro entre tenants diferentes.

### Implicações para o schema e testes

- Modelar sessões de caixa por unidade (`cash_sessions`) e movimentos/lançamentos associados (`cash_movements` ou entidade equivalente), com autoria e trilha de auditoria.
- Permitir múltiplos pagamentos por fatura (`payments`) e, se um único recebimento puder combinar formas, decompor a composição em registros de alocação (`payment_tenders` ou equivalente).
- Estornos devem referenciar o pagamento e, quando aplicável, a parcela/forma original, com valor e motivo; validar limites para impedir estorno acima do valor efetivamente recebido.
- Valores monetários usam `numeric`, e operações de pagamento, alocação, atualização de saldo e movimentação de caixa devem ser transacionais e idempotentes.
- Testes obrigatórios: caixa de uma unidade não recebe lançamentos de outra sem operação autorizada; relatórios consolidados correspondem à soma dos dados permitidos; pagamentos parciais e mistos calculam corretamente o saldo; estornos não excedem o valor recebido e preservam o histórico; fechamento de caixa reconcilia os valores por forma de pagamento.


## 17. Regra confirmada: fotos permitidas e vídeos não permitidos em prontuários/atendimentos

Decisão de produto confirmada:

- O VetHub permite anexar **fotos** aos prontuários e atendimentos.
- **Vídeos não são permitidos** como anexos de prontuários ou atendimentos.
- A aplicação e a API devem validar o tipo real do arquivo, não confiar somente na extensão ou no MIME informado pelo cliente.
- A lista de formatos de imagem aceitos, limites de tamanho/dimensões, compressão, armazenamento, backup, retenção e permissões de visualização ainda será definida antes da implementação.
- O suporte a PDFs e outros documentos clínicos permanece pendente de decisão; não deve ser presumido a partir desta regra.
- Fotos são dados clínicos potencialmente sensíveis: acesso, download, exportação, auditoria e retenção devem seguir as mesmas regras de autorização e proteção do prontuário.
- A TV/Fila H não recebe anexos nem URLs de fotos.

### Implicações para o schema e testes

- Metadados de anexos de imagem devem identificar tenant, paciente/atendimento relacionado, unidade de origem quando aplicável, autor, data de envio, tipo validado, tamanho e chave opaca de armazenamento.
- O conteúdo binário deve ficar em armazenamento privado, com autorização server-side para leitura; não usar URLs públicas permanentes.
- Rejeitar vídeos no cliente e, obrigatoriamente, na API/serviço local. Validar assinatura/conteúdo do arquivo (magic bytes) e limites definidos, além de MIME/extensão.
- Testes obrigatórios: foto autorizada pode ser enviada e consultada por profissional com permissão; vídeo é rejeitado mesmo com extensão/MIME adulterados; usuário de outro tenant não acessa nem obtém URL do anexo; TV e dispositivos da Fila H não recebem conteúdo ou referência acessível ao arquivo.


## 18. Regra confirmada: histórico clínico imutável e correções auditáveis

Decisão de produto confirmada:

- Informações clínicas registradas não podem ser apagadas definitivamente nem sobrescritas sem histórico.
- Uma correção deve preservar o conteúdo anterior e registrar uma nova versão ou evento corretivo.
- Cada alteração deve identificar o autor, data/hora, tenant, unidade, registro afetado e motivo informado para a correção.
- O histórico deve permitir reconstruir o que estava registrado antes e depois da alteração, bem como a sequência de autores e horários.
- A interface deve distinguir claramente o conteúdo vigente das versões anteriores e indicar que houve correção.
- Exclusão lógica ou arquivamento não pode eliminar versões históricas. Retenção, anonimização e eventual bloqueio de acesso devem seguir política própria, sem adulterar a trilha de auditoria.
- Correções devem respeitar permissões clínicas específicas. Acesso administrativo ou suporte técnico não concede automaticamente permissão para alterar prontuários.
- Eventos de auditoria devem ser protegidos contra alteração e exclusão por usuários comuns e por fluxos normais da aplicação.
- Não registrar tokens, credenciais ou cópias desnecessárias de dados sensíveis nos metadados de auditoria.

### Implicações para o schema e testes

- Modelar versões de notas e registros clínicos (por exemplo, consultation_note_versions) ou eventos de alteração append-only, mantendo vínculo com o registro lógico original.
- Registrar actor_user_id, membership_id, tenant_id, unit_id, occurred_at, reason e correlação da operação, conforme aplicável.
- Atualizações concorrentes devem usar controle de versão/optimistic locking para impedir que uma edição sobrescreva silenciosamente outra.
- Correção deve ocorrer em transação: criar versão/evento histórico e atualizar a projeção vigente de forma atômica.
- Exclusão definitiva de versões históricas não deve estar disponível em rotas normais de CRUD.
- Testes obrigatórios: correção preserva a versão anterior; autor, horário e motivo ficam registrados; usuários sem permissão não corrigem; edições concorrentes não perdem conteúdo; consultas de auditoria respeitam tenant e permissões; exclusão/arquivamento não remove a trilha histórica.
