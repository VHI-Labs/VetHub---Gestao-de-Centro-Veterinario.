# Escopo offline — primeira versão do VetHub

> Status: decisão de produto confirmada para o primeiro release. Este documento define comportamento e requisitos; não é schema SQL nem autorização para executar migrations.

## 1. Princípio

O VetHub deve continuar permitindo a operação assistencial essencial da clínica quando a conexão com a internet cair. O funcionamento offline ocorre na infraestrutura local da própria clínica, por meio do aplicativo Windows e do Local Bridge da unidade.

Offline não significa que todos os módulos e todos os dados estarão disponíveis em qualquer dispositivo. Cada instalação mantém somente os dados necessários ao seu escopo operacional e às permissões dos profissionais.

## 2. Escopo obrigatório no primeiro release

As seguintes operações devem funcionar sem internet, desde que o serviço local e a rede LAN da clínica estejam disponíveis:

- Recepção e registro operacional de chegada.
- Triagem e inclusão/atualização de entradas na Fila H.
- Abertura e registro de atendimentos, inclusive atendimento avulso sem cadastro permanente obrigatório de tutor/paciente.
- Consulta ao histórico clínico que já esteja sincronizado e autorizado para o profissional.
- Registro de evoluções e correções clínicas, preservando autoria, horário e histórico imutável.
- Captura e armazenamento local de fotos clínicas permitidas, respeitando as permissões e regras de anexos.
- Exibição e atualização da Fila H nas TVs/dispositivos da rede local, incluindo o atraso mínimo de 8 segundos já definido para chamadas.

A disponibilidade offline de uma informação depende de ela já existir no armazenamento local ou ter sido criada durante a sessão offline. O sistema deve indicar claramente quando um histórico consultado está desatualizado ou quando há dados que ainda não foram sincronizados.

## 3. Fora do escopo offline garantido no primeiro release

As funções abaixo dependem de internet ou de validação/definição própria e não devem ser prometidas como disponíveis offline nesta primeira versão:

- Cadastro, contratação, convite e recuperação central de identidades profissionais.
- Administração VHI Labs, criação de tenants, licenças, planos e cobrança SaaS.
- Ativação inicial de uma clínica/dispositivo que ainda não tenha sido provisionado.
- Atualizações de versão, download de instaladores e distribuição de módulos.
- Operações que dependam de dados ainda não baixados/sincronizados para a unidade.
- Portal/site administrativo central e integrações externas.

O funcionamento offline de estoque e financeiro não está confirmado por esta decisão e deverá ser definido separadamente antes de ser anunciado ou implementado como requisito.

## 4. Arquitetura e autoridade dos dados

- O Local Bridge é o serviço operacional da unidade e coordena o acesso LAN, a persistência local e a sincronização.
- O SQLite local mantém o estado operacional necessário, a fila de eventos pendentes e os metadados de sincronização.
- O backend central administra plataforma, identidade, memberships, licenças e configurações comerciais; não se torna automaticamente repositório de prontuários ou dados clínicos locais.
- A perda de internet não pode apagar nem invalidar registros já aceitos pelo serviço local.
- A disponibilidade offline exige que o serviço local e a LAN estejam funcionando. Falha do PC principal/Local Bridge é cenário distinto e depende da estratégia de redundância/failover ainda pendente.

## 5. Escrita offline, outbox e sincronização

Toda escrita offline aceita deve ser persistida localmente antes de a interface confirmar sucesso ao profissional.

Cada evento pendente deve possuir, no mínimo, identificador global único, tenant, unidade, entidade/registro afetado, autor e membership usados no momento da operação, dispositivo/instalação, horário local de ocorrência, sequência local, versão-base quando aplicável, tipo de operação e estado de sincronização.

Requisitos:

- Usar padrão outbox/event log durável; não depender apenas de estado em memória ou cache do navegador.
- Gerar identificadores idempotentes para que reenvios após timeout/reconexão não dupliquem atendimentos, evoluções, fotos, chamadas ou movimentações.
- Sincronizar eventos de forma retomável, com confirmação por evento/lote e backoff para falhas temporárias.
- Preservar a ordem causal de eventos relacionados ao mesmo atendimento/paciente quando a ordem for relevante.
- Não descartar eventos pendentes após erro, reinício do aplicativo ou reinicialização do Windows.
- Exibir pendências, último sync, falhas e necessidade de intervenção sem expor dados clínicos desnecessários.
- Para fotos, persistir o arquivo e seus metadados de forma durável antes da confirmação; registrar identificador, tamanho, tipo validado, hash/checksum e vínculo clínico. O envio deve ser retomável e idempotente, inclusive para arquivos grandes, sem criar anexos duplicados.
- O sucesso de uma operação com foto só pode ser confirmado quando tanto o registro quanto o arquivo estiverem persistidos localmente e vinculados de forma consistente.

Os horários locais devem ser preservados como horário de ocorrência, mas não podem ser tratados isoladamente como prova de ordenação ou horário confiável. Usar sequência monotônica por instalação e registrar referência de horário/offset conhecido quando disponível; divergências relevantes de relógio devem ser sinalizadas na sincronização, sem reescrever silenciosamente o horário original.

## 6. Conflitos e concorrência

A sincronização não pode resolver conflitos por “última gravação vence” quando isso apagar informação clínica ou operacional.

- Eventos clínicos são append-only/versionados; correções preservam a versão anterior e exigem autoria e motivo conforme a regra de auditoria clínica.
- Atualizações concorrentes devem usar versão-base/optimistic locking ou fluxo explícito de reconciliação.
- Em caso de conflito, manter ambas as contribuições de forma rastreável e sinalizar a necessidade de revisão por profissional autorizado; nunca descartar silenciosamente uma delas.
- A mesma operação reenviada deve ser idempotente.
- Regras específicas de resolução para fila, agenda, estoque e financeiro precisam ser definidas por módulo antes de habilitar escrita offline nesses domínios.

## 7. Segurança, autorização e privacidade

- Aplicar autorização no serviço local/API em cada leitura e escrita; a interface não é barreira de segurança.
- Respeitar tenant, membership, unidade, papel e permissões também durante períodos sem internet.
- O acesso offline deve depender de uma autorização/lease previamente provisionada, vinculada ao usuário, instalação, tenant, unidade e escopo de permissões. A lease deve ter validade limitada e ser renovada quando houver conexão.
- A duração máxima da lease e a política de renovação são decisões obrigatórias antes do piloto. Até essa definição, não se deve implementar acesso offline indefinido.
- Se a lease expirar sem renovação, o sistema deve bloquear novas leituras clínicas protegidas e novas escritas clínicas para aquele usuário, preservando e permitindo sincronizar com segurança os eventos que já foram aceitos localmente. A recuperação de acesso exige revalidação online ou procedimento administrativo seguro previamente definido.
- Uma revogação ocorrida no servidor enquanto a clínica está desconectada não pode ser conhecida imediatamente pelo Local Bridge. O risco fica limitado pela validade curta da lease; após a expiração, o acesso protegido deve falhar fechado. A interface deve informar que a autorização offline está vencida ou desatualizada.
- O armazenamento local deve ser protegido por controles do sistema operacional e criptografia adequada em repouso, com gestão segura das chaves.
- O serviço local deve autenticar dispositivos e conexões LAN; IP, hostname ou URL não são credenciais.
- TVs e dispositivos da Fila H recebem somente os dados mínimos necessários à chamada, nunca prontuários, fotos ou dados pessoais/clínicos desnecessários.
- Dados de tenants diferentes permanecem isolados. A sincronização nunca pode cruzar CNPJs/tenants.
- A sincronização central de dados clínicos não é automática nem implícita; qualquer fluxo futuro de backup, suporte ou telemetria deve ter finalidade, escopo, controles e governança próprios.

## 8. Recuperação e observabilidade

- Após reinício do aplicativo ou Windows, o Local Bridge deve recuperar o estado persistido e continuar a sincronização pendente.
- Após retorno da internet, a sincronização deve retomar sem exigir recadastro ou reentrada manual dos registros já confirmados localmente.
- O operador deve conseguir identificar se a unidade está online, offline, sincronizando ou com falha de sincronização.
- Logs técnicos devem permitir diagnosticar falhas sem registrar tokens, senhas ou conteúdo clínico desnecessário.
- Backup e restauração do banco local e da outbox são requisitos operacionais; a política de retenção e os procedimentos detalhados serão definidos antes do piloto.
- A restauração deve preservar a consistência entre banco, outbox e arquivos de fotos; não pode marcar como sincronizado um arquivo ausente ou incompleto.

## 9. Critérios mínimos de aceite

1. Desconectar a internet não impede recepção, triagem, abertura de atendimento, evolução clínica e operação local da Fila H enquanto a LAN e o Local Bridge estiverem disponíveis.
2. Um atendimento avulso pode ser criado offline sem cadastro permanente obrigatório de tutor/paciente.
3. Uma consulta ao histórico só apresenta dados locais previamente sincronizados e autorizados, indicando quando estão desatualizados.
4. Registros confirmados offline sobrevivem ao fechamento do aplicativo e à reinicialização do Windows.
5. Ao restaurar a internet, eventos pendentes são sincronizados sem duplicação.
6. Fotos confirmadas localmente sobrevivem a reinícios e são sincronizadas integralmente, com integridade verificada e sem duplicação.
7. Conflitos clínicos preservam todas as versões/contribuições e exigem reconciliação explícita quando necessário.
8. Usuário sem permissão, membership inválido ou tenant diferente não obtém acesso por estar conectado à LAN ou por a unidade estar offline.
9. A expiração da autorização offline bloqueia novo acesso clínico protegido, sem apagar eventos já aceitos e pendentes de sincronização.
10. A TV/Fila H continua operando na LAN e não recebe anexos ou conteúdo clínico.
11. Falhas de sincronização são visíveis e não provocam perda silenciosa de dados.

## 10. Decisões ainda pendentes

- Estratégia de failover quando o PC principal/Local Bridge ficar indisponível.
- Duração máxima da lease offline, renovação e procedimento seguro para revalidação.
- Política de backup, retenção, restauração e recuperação de desastre do armazenamento local, incluindo arquivos anexos.
- Quais módulos além do escopo assistencial/Fila H terão escrita offline em releases posteriores.
- Regras de reconciliação específicas para cada módulo que venha a receber suporte offline.

Essas pendências não reduzem o compromisso do primeiro release com o escopo obrigatório definido nas seções 2 e 9. Os itens de autorização offline e recuperação/backup são bloqueadores para o piloto, não permissões para postergar sua definição.
