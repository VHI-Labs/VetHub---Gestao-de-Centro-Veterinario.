# Arquitetura técnica — Desktop, Local Bridge e sincronização

> Status: proposta arquitetural para revisão. Este documento consolida decisões de produto e define contratos e limites entre componentes; não implementa serviços, não cria schema executável e não autoriza migração ou alteração de produção.

## 1. Objetivo e princípios

Preparar o VetHub para operação desktop Windows, com funcionamento assistencial essencial na rede local da clínica e administração da plataforma pela VHI Labs.

Princípios obrigatórios:

- A aplicação web atual continua funcionando durante a migração.
- O desktop e o Local Bridge são componentes separados: fechar a interface não pode interromper o serviço local.
- Dados clínicos e operacionais permanecem na infraestrutura local da clínica por padrão.
- O backend central administra a plataforma e não recebe prontuários ou dados clínicos por padrão.
- Toda autorização é validada no serviço que executa a operação; a interface nunca é a fronteira de segurança.
- Tenant, unidade, membership, papel e permissões são explícitos em todos os contextos.
- CNPJs distintos permanecem tenants isolados, mesmo quando pertencem ao mesmo grupo econômico.
- Escritas offline são duráveis antes de serem confirmadas e sincronizadas de forma idempotente.
- Nenhuma migração destrutiva ou desligamento do Supabase ocorre antes de paridade, piloto, rollback testado e autorização explícita.

## 2. Stack tecnológica definida

| Camada | Tecnologia | Responsabilidade |
|---|---|---|
| Desktop Windows | Tauri 2 | Empacotamento, ciclo de vida da janela, integração nativa e distribuição |
| Interface | React + TypeScript | Telas e experiência já existente, desacopladas progressivamente dos serviços Supabase |
| Componentes nativos | Rust | Comandos Tauri mínimos e integração com recursos do Windows |
| Serviço local | Rust | Local Bridge independente, LAN, persistência, sincronização e Fila H |
| Banco local | SQLite | Dados operacionais necessários, event log, outbox e estado de sincronização |
| Backend central | NestJS + TypeScript + Node.js | API modular para identidade profissional, tenants, memberships, licenças, planos, módulos, branding, dispositivos e coordenação autorizada |
| Banco central | PostgreSQL | Persistência administrativa e de plataforma |
| Comunicação local | HTTP para comandos/consultas e WebSocket para eventos, sobre canal autenticado | Comunicação entre Desktop, Local Bridge e dispositivos LAN |

A escolha de Tauri 2 substitui a avaliação anterior de Electron. Node.js será runtime exclusivamente da API central; não será utilizado no Local Bridge. O backend será organizado em módulos NestJS, com responsabilidades e contratos explícitos entre domínios.

### 2.1 Diretrizes para a API central NestJS

- Separar módulos por domínio, evitando um módulo genérico com responsabilidades misturadas.
- Manter controllers como camada de transporte; regras de negócio ficam em serviços/casos de uso.
- Validar entradas e contratos na fronteira da API.
- Aplicar autenticação e autorização server-side em toda operação protegida.
- Isolar tenant e unidade no contexto validado da requisição; nunca confiar apenas em IDs enviados pelo cliente.
- Versionar contratos públicos e manter compatibilidade explícita com Desktop e Local Bridge.
- Centralizar configuração e segredos em mecanismos próprios de ambiente/secret management; nunca embutir segredos no frontend.
- Incluir logs estruturados e observabilidade sem conteúdo clínico desnecessário.
- Testar isolamento entre tenants, memberships e permissões, incluindo cenários negativos.
- Não permitir que a API central receba ou armazene dados clínicos por conveniência.

A adoção do NestJS não define, por si só, ORM, estratégia de migrations, provedor de hospedagem ou mecanismo de autenticação. Essas escolhas serão registradas em decisões técnicas próprias após inventário e avaliação de requisitos.

## 3. Componentes e responsabilidades

### 3.1 VetHub Desktop

- Executa a interface React/TypeScript dentro do shell Tauri.
- Apresenta login, seleção de contexto, módulos e estado de conectividade/sincronização.
- Comunica-se com o Local Bridge usando contrato versionado e autenticação de dispositivo/usuário.
- Solicita operações; não decide sozinho se o usuário pode executá-las.
- Não contém segredos administrativos, chaves privadas compartilhadas ou credenciais permanentes embutidas.
- Não recebe acesso irrestrito ao filesystem, shell ou APIs nativas.

### 3.2 Local Bridge

- Executa como serviço Windows independente da janela desktop no computador principal da clínica.
- Inicializa automaticamente, monitora saúde e recupera estado após reinicialização.
- É autoridade operacional local para as operações offline autorizadas da unidade.
- Valida identidade, tenant, unidade, membership, escopo, permissões e autorização offline em cada operação.
- Persiste transações e eventos no SQLite antes de confirmar sucesso.
- Mantém outbox durável e sincronização retomável com o backend central.
- Publica eventos mínimos para desktops e TVs autorizados na LAN.
- Gerencia temporização persistente da Fila H; o navegador/TV não controla o relógio de liberação.
- Não expõe endpoints à internet por padrão; a sincronização central é iniciada por conexão de saída.

### 3.3 Backend central VHI Labs

- Gerencia cadastro administrativo da pessoa jurídica contratante, tenants, unidades, profissionais, memberships, licenças, planos, módulos, branding, dispositivos e versões.
- Emite/renova credenciais e autorizações offline conforme política definida.
- Recebe somente dados administrativos/técnicos necessários e eventos explicitamente autorizados.
- Não recebe automaticamente tutores, pacientes, prontuários, evoluções, fotos, fila, estoque ou financeiro.
- Aplica autorização server-side e registra auditoria administrativa.

### 3.4 TV e dispositivos LAN

- São clientes de escopo mínimo, pareados e revogáveis.
- A TV recebe somente senha/identificador e dados mínimos de chamada necessários à exibição.
- Não recebe prontuários, fotos, histórico clínico ou credenciais de usuário.
- A TV não pode executar operações clínicas nem ampliar o próprio escopo.

## 4. Topologia e fronteiras de confiança

```
                    INTERNET
                       |
          +------------+-------------+
          |                          |
   VetHub Admin Web            API VHI Labs
          |                          |
          +--------------------------+
                                     |
                         PostgreSQL central
                         (gestão da plataforma)
                                     ^
                                     | conexão de saída
==================== FRONTEIRA DA CLÍNICA ====================
                                     |
                        PC principal / Windows
                   +--------------------------------+
                   | Local Bridge (Rust service)    |
                   | SQLite + event log + outbox    |
                   | arquivos clínicos locais       |
                   +--------------------------------+
                       |            |           |
                 LAN autenticada   LAN       LAN
                       |            |           |
                 Desktop A     Desktop B      TV/Fila H
                 Tauri 2       Tauri 2        cliente mínimo
```

A rede local não é considerada confiável por natureza. Estar no mesmo Wi-Fi, conhecer IP/hostname ou possuir uma URL não concede acesso.

A falha de internet e a falha do PC principal são cenários distintos. O primeiro deve ser suportado no escopo offline V1; o segundo depende de estratégia de failover ainda pendente.

## 5. Contratos entre componentes

Os contratos devem ser versionados independentemente dos detalhes internos de implementação.

### 5.1 Desktop ↔ Local Bridge

Contrato local versionado, com:

- identificação da instalação, dispositivo, tenant e unidade;
- autenticação do dispositivo e contexto do usuário;
- comandos explícitos por domínio, sem SQL arbitrário ou acesso genérico ao banco;
- identificador idempotente para toda operação mutável;
- resposta com resultado, identificador do evento/registro, versão e estado de sincronização;
- erros tipados (não autorizado, lease expirada, conflito, validação, indisponibilidade, versão incompatível);
- endpoint de health/status sem dados clínicos;
- negociação de versão e rejeição segura de clientes incompatíveis.

A implementação deve definir limites de payload, timeouts, rate limits e política de compatibilidade. Não assumir que uma atualização do desktop e do serviço ocorrerá simultaneamente.

### 5.2 Local Bridge ↔ Backend central

A sincronização utiliza envelopes de eventos autenticados e idempotentes. O backend central deve aceitar apenas os tipos de evento e metadados explicitamente permitidos pela governança de dados.

O protocolo deve suportar:

- autenticação de instalação/serviço e rotação/revogação;
- versão de protocolo e versão de schema;
- cursor/offset de sincronização;
- lotes limitados e retomáveis;
- confirmação explícita por evento ou lote;
- deduplicação por identificador global;
- backoff e retomada após falha;
- rejeição de tenant/unidade incompatíveis;
- reconciliação sem apagar eventos locais não confirmados.

Não enviar payload clínico para telemetria, logs ou sincronização central por conveniência.

### 5.3 Local Bridge ↔ TV

Canal somente leitura, com credencial individual escopada à unidade e ao canal da TV. Eventos da Fila H devem carregar apenas os campos de apresentação necessários. A TV reconecta e recupera o estado mínimo autorizado.

## 6. Persistência local e eventos

SQLite é a fonte operacional local para os fluxos offline V1, coordenado exclusivamente pelo Local Bridge. Os clientes desktop não abrem o arquivo SQLite diretamente.

Cada escrita aceita deve ocorrer em transação local que persista, de forma consistente:

1. alteração/registro operacional;
2. evento correspondente;
3. entrada da outbox;
4. identificador idempotente;
5. autoria, membership, tenant, unidade e dispositivo;
6. sequência local e referência de versão-base, quando aplicável.

A interface só confirma sucesso após o commit local. A confirmação de sincronização central é um estado posterior, não condição para aceitar uma operação offline permitida.

Requisitos complementares:

- IDs globais únicos gerados localmente.
- Outbox durável e reprocessável após restart.
- Deduplicação no serviço local e no backend.
- Ordem causal preservada onde for relevante.
- Eventos clínicos append-only/versionados; correções preservam versão anterior, autor e motivo.
- Optimistic locking/reconciliação explícita para concorrência.
- Proibido last-write-wins indiscriminado para dados clínicos.
- Arquivos de fotos persistidos com metadados, hash/checksum e vínculo clínico; banco e arquivo devem ser consistentes antes da confirmação.
- Backup deve abranger SQLite, outbox, event log e arquivos, com restauração consistente.

Este documento não define tabelas ou migrations SQL. O schema só deve ser desenhado depois de inventário completo das entidades, constraints, relações, histórico e eventos.

## 7. Identidade, autorização e pareamento

### 7.1 Identidade profissional

- Login profissional e identidade central são gerenciados pelo backend VHI Labs.
- Um profissional só acessa tenants nos quais possui membership explícito e ativo.
- Membership, papel e permissões são independentes por tenant e unidade.
- Ser contratado por uma clínica não concede acesso a outro CNPJ.
- O serviço local valida o contexto autorizado em cada comando, inclusive offline.

### 7.2 Autorização offline

- A autorização offline é provisionada previamente e vinculada a usuário, instalação, tenant, unidade e escopo.
- Deve possuir validade limitada e ser renovada quando online.
- A duração máxima, janela de renovação e procedimento de revalidação ainda precisam ser decididos.
- Expirada a autorização, novas leituras/escritas clínicas protegidas são bloqueadas; eventos já aceitos permanecem íntegros e podem ser sincronizados com segurança.
- Revogações ocorridas enquanto desconectado só são conhecidas na reconexão ou expiração da autorização. O risco deve ser limitado pela validade definida, sem acesso offline indefinido.

### 7.3 Pareamento de dispositivos

- Bootstrap de uso único, curta duração e aprovado por responsável autenticado.
- Credencial individual por dispositivo, escopada a tenant, unidade e finalidade.
- Credenciais podem ser renomeadas, rotacionadas e revogadas.
- QR Code/código temporário não contém credencial permanente.
- IP, hostname, URL, CORS ou Origin não substituem autenticação.
- Aplicar proteção contra DNS rebinding, abuso de Origin, força bruta, exposição desnecessária de portas e acesso entre tenants.

Os mecanismos criptográficos concretos, armazenamento de chaves no Windows e política de certificados devem ser definidos em uma especificação de segurança antes do piloto; não improvisar criptografia própria.

## 8. Fila H

A Fila H é operada localmente pelo Local Bridge:

1. Recepção envia uma solicitação com chave idempotente.
2. Local Bridge valida permissão e persiste a solicitação.
3. Recepção recebe confirmação de que a chamada foi aceita, com indicação do atraso.
4. O serviço local controla o instante de liberação.
5. A TV autorizada recebe o evento após o atraso mínimo de 8 segundos.
6. Cancelamentos, reconexões e reinicializações recuperam o estado sem duplicar chamadas.

A TV não calcula o prazo e não pode antecipar a exibição. O estado da temporização deve sobreviver a reinicializações. O comportamento exato para cancelamento, falha do serviço e mudança de relógio deve ser coberto por testes.

## 9. Distribuição e ciclo de vida Windows

Antes do piloto, definir e testar:

- instalador Windows x64 e requisitos mínimos de sistema;
- assinatura de código e verificação de integridade dos artefatos;
- atualização assinada, canais de release e política de rollout;
- compatibilidade entre versões do Desktop, Local Bridge e schema local;
- migrações locais reversíveis ou estratégia segura de forward recovery;
- rollback do aplicativo sem perda de dados;
- inicialização automática e recuperação do serviço;
- logs técnicos sanitizados, health checks e diagnóstico local;
- desinstalação que não apague dados clínicos sem fluxo explícito e autorizado.

A atualização do serviço local e do desktop precisa ser coordenada para evitar incompatibilidade de protocolo. Atualizações não devem ser obrigatórias durante um atendimento em andamento.

## 10. Dados, privacidade e multi-tenancy

### Ambiente local da clínica

Por padrão: tutores, pacientes, prontuários, consultas, triagens, vacinas, exames, cirurgias, prescrições, fila, fotos clínicas, estoque, financeiro e demais dados operacionais.

### Ambiente central VHI Labs

Somente dados necessários à gestão da plataforma: cadastro administrativo/contratual, CNPJ, contatos, profissionais, memberships, licenças, planos, módulos, branding, dispositivos, versões e suporte técnico sem conteúdo clínico.

Qualquer backup externo, telemetria, suporte remoto ou sincronização que envolva dados pessoais/clínicos exige finalidade, base legal, escopo, controles, transparência e configuração próprios.

Tenant é a pessoa jurídica identificada pelo CNPJ. Unidades da mesma pessoa jurídica pertencem ao mesmo tenant conforme cadastro validado; CNPJs diferentes são tenants isolados por padrão. Não criar acesso transversal por grupo econômico.

## 11. Estratégia de migração

1. Exportar e validar o schema real do Supabase, políticas RLS, funções, triggers, buckets, jobs e dados de referência.
2. Criar testes de caracterização para fluxos atuais, autorização e regras de domínio.
3. Definir contratos por domínio e separar a interface dos clientes de persistência Supabase.
4. Construir backend central e identidade, sem migrar dados clínicos automaticamente.
5. Construir Local Bridge e SQLite com escopo pequeno, começando por health, pareamento e Fila H.
6. Integrar o shell Tauri ao contrato local e manter a aplicação web funcionando.
7. Implementar outbox/sync e testar queda/retorno de internet, conflitos e reinicialização.
8. Executar piloto com backup/restauração, failover planejado, testes negativos multi-tenant e validação de paridade.
9. Desligar Supabase somente após aceite explícito e rollback comprovado.

Não reconstruir schema legado com base apenas em documentação incompleta. A auditoria atual aponta que arquivos SQL citados em documentação não estão presentes no branch analisado; consultar histórico Git e ambiente autorizado antes de inferir estrutura.

## 12. Decisões ainda pendentes (bloqueadores antes do piloto)

- Duração máxima da lease offline, renovação e revalidação.
- Estratégia de failover do PC principal/Local Bridge.
- Política de backup, retenção, restauração e recuperação de desastre.
- Armazenamento seguro de chaves e certificados no Windows e protocolo criptográfico final.
- Assinatura de código, certificados e canal de atualização.
- Schema local e central completo, após inventário do schema real legado.
- Regras de reconciliação específicas para agenda e demais módulos futuros.
- Requisitos mínimos de hardware, Windows suportado e dimensionamento por clínica.
- Estratégia de autenticação/sessões, ORM e migrations do backend, hospedagem e provedores de observabilidade.

## 13. Critérios de revisão desta proposta

- [ ] Stack Tauri 2 + React + TypeScript + Rust + SQLite + NestJS + PostgreSQL confirmada.
- [ ] Responsabilidades e fronteiras de confiança revisadas.
- [ ] Contratos Desktop/Bridge/Backend/TV revisados.
- [ ] Modelo de eventos e idempotência revisados.
- [ ] Identidade, membership e autorização offline revisadas.
- [ ] Privacidade e isolamento por CNPJ revisados.
- [ ] Pendências e bloqueadores do piloto atribuídos a issues próprias.
- [ ] Nenhuma migration ou alteração de produção incluída nesta etapa.
