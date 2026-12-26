# Contrato de backend — identidade, tenants, memberships e autorização

> Status: proposta técnica para revisão. Este documento define fronteiras, conceitos, regras e contratos esperados para a API central NestJS. Não implementa autenticação, não cria migrations/schema executável e não autoriza migração de dados ou alteração de produção.

## 1. Objetivo e escopo

Estabelecer a fundação de segurança do backend central VHI Labs antes da implementação dos módulos de negócio.

Domínios cobertos:

- **Identity:** identidade de acesso, autenticação e sessões.
- **Professionals:** perfil profissional associado a uma identidade.
- **Tenants:** pessoas jurídicas contratantes, identificadas e validadas por CNPJ.
- **Units:** unidades/filiais pertencentes a um tenant.
- **Memberships:** vínculos explícitos entre profissionais e tenants.
- **Authorization:** papéis, permissões, escopos e decisões de acesso.

Este contrato trata da administração central da plataforma. Não transfere prontuários, tutores, pacientes ou outros dados clínicos para o PostgreSQL central. A autorização operacional local também deverá ser aplicada pelo Local Bridge, inclusive durante períodos offline.

## 2. Princípios obrigatórios

1. Uma identidade representa uma pessoa/conta de acesso; um perfil profissional representa seus dados profissionais.
2. Um tenant representa uma pessoa jurídica (CNPJ), não uma marca, grupo econômico ou conjunto informal de sócios.
3. CNPJs diferentes são tenants independentes, mesmo quando compartilham marca, endereço, sócios ou grupo econômico.
4. Unidades/filiais da mesma pessoa jurídica pertencem ao mesmo tenant.
5. Nenhum acesso a tenant é concedido por inferência, domínio de e-mail, marca, grupo econômico ou semelhança cadastral.
6. Todo vínculo profissional-clínica é explícito, individual, auditável e revogável.
7. Papéis e permissões são avaliados no contexto do tenant e, quando aplicável, da unidade.
8. O frontend nunca é a fronteira de segurança. Toda operação protegida é autorizada no backend que a executa.
9. IDs enviados pelo cliente identificam recursos solicitados; não provam que o solicitante pode acessá-los.
10. A ausência de uma concessão válida resulta em negação por padrão.
11. Acesso administrativo da VHI Labs é separado do acesso de profissionais às clínicas.
12. Não existe acesso transversal automático entre tenants.

## 3. Modelo conceitual

### 3.1 Identity

Representa a conta de autenticação e seus meios de acesso.

Responsabilidades:

- identificador interno estável;
- identificador de login;
- credenciais e fatores de autenticação, ou referência ao provedor escolhido;
- estado da conta (pendente, ativa, bloqueada, encerrada);
- sessões, revogação e eventos de segurança;
- recuperação e alteração de credenciais.

O login profissional utilizará a identidade no domínio `@vethub`, conforme a decisão de produto. Isso não significa presumir que exista uma caixa postal real nesse domínio. A política de emissão, entrega, recuperação e verificação desses logins deverá ser definida antes da implementação.

Uma identidade não concede, por si só, acesso a nenhuma clínica.

### 3.2 Professional

Representa o perfil profissional vinculado a uma identidade.

Responsabilidades:

- nome e dados de perfil necessários ao produto;
- dados profissionais estritamente necessários;
- vínculo com a identidade;
- estado do perfil;
- referências para memberships.

O perfil não armazena permissões globais implícitas. A existência de um perfil profissional não cria vínculo com qualquer tenant.

### 3.3 Tenant

Representa uma pessoa jurídica contratante, identificada pelo CNPJ validado.

Responsabilidades:

- identificação legal e dados administrativos/contratuais;
- estado operacional da conta da clínica na plataforma;
- plano/licença e módulos habilitados;
- relacionamento com suas unidades;
- configurações administrativas da pessoa jurídica.

Não criar entidade de grupo econômico com capacidade de conceder acesso entre CNPJs. Eventual integração futura entre pessoas jurídicas deverá ser um produto separado, opt-in, com análise jurídica, contratual e de proteção de dados.

### 3.4 Unit

Representa uma unidade/filial da mesma pessoa jurídica.

- Toda unidade pertence a exatamente um tenant.
- Uma unidade não pode ser movida para outro tenant por simples edição cadastral.
- Acesso à unidade exige membership válido no tenant proprietário e escopo que inclua aquela unidade.
- Visões consolidadas de tenant devem respeitar as permissões concedidas para cada unidade.

### 3.5 Membership

Representa o vínculo explícito de um profissional com um tenant.

A relação é independente para cada combinação profissional/tenant. O mesmo profissional pode ter memberships em diferentes clínicas, mas cada uma deve ser criada, aprovada, suspensa e encerrada separadamente.

Campos conceituais:

- profissional;
- tenant;
- estado (invited, active, suspended, revoked/ended);
- data de início e, quando aplicável, término;
- quem convidou/aprovou/alterou;
- papéis e concessões de acesso associados;
- escopo de unidades;
- histórico de alterações.

Membership não deve ser inferido a partir de contratação declarada em outro tenant.

### 3.6 Authorization

Avalia se uma identidade pode executar uma ação sobre um recurso em determinado contexto.

A decisão considera, no mínimo:

- identidade autenticada e ativa;
- perfil profissional válido, quando a operação exigir;
- tenant solicitado e ativo;
- membership ativo para aquele tenant;
- unidade pertencente ao tenant;
- papel/concessão de permissão aplicável;
- escopo do recurso;
- estado da licença/módulo, quando a operação depender dele;
- restrições adicionais e estado do recurso.

A autorização deve ser centralizada em políticas reutilizáveis, sem espalhar verificações ad hoc pelos controllers.

## 4. Relações e cardinalidade

Modelo lógico conceitual:

```
Identity 1 ─── 0..1 Professional
Professional 1 ─── N Membership
Tenant 1 ─── N Unit
Tenant 1 ─── N Membership
Membership 1 ─── N RoleAssignment
Role 1 ─── N Permission
RoleAssignment N ─── 1 Role
RoleAssignment 1 ─── N UnitScope (quando escopado a unidades)
```

Restrições:

- Uma identidade não pode ser associada a dois perfis profissionais ativos sem uma decisão explícita de produto.
- Deve existir no máximo um membership vigente para a mesma combinação profissional/tenant; recontratação deve preservar histórico, reativando ou criando novo vínculo conforme política de auditoria definida.
- Memberships de tenants diferentes nunca compartilham concessões automaticamente.
- Toda unidade referenciada por uma concessão deve pertencer ao mesmo tenant do membership.
- Exclusões físicas não devem apagar o histórico de vínculos e decisões de acesso.

A representação física (tabelas, chaves, índices e constraints) será definida em uma ADR/schema posterior.

## 5. Escopo de papéis e permissões

### 5.1 Papéis não são identidade

Um papel descreve um conjunto nomeado de permissões. Ele não deve ser gravado como atributo global da pessoa.

Exemplo: a mesma profissional pode ser administradora no Tenant A e veterinária no Tenant B. A mudança de contexto não pode transportar o papel de um tenant para outro.

### 5.2 Escopos

Concessões podem ter escopo:

- **Tenant:** ações administrativas da pessoa jurídica, dentro das permissões concedidas.
- **Unidade:** ações limitadas a uma ou mais unidades pertencentes ao tenant.
- **Recurso:** restrições adicionais para um recurso específico, quando o domínio exigir.

Uma concessão de tenant não deve significar automaticamente acesso irrestrito a todos os dados operacionais de todas as unidades. A permissão precisa declarar se a ação é administrativa/consolidada ou se inclui leitura/alteração operacional por unidade.

### 5.3 Papéis iniciais como catálogo, não como permissões mágicas

O catálogo inicial poderá contemplar funções como:

- proprietário/administrador da clínica;
- gerente/gestor de unidade;
- veterinário;
- recepção;
- técnico/auxiliar;
- financeiro;
- visualizador/auditoria.

Esses nomes são modelos de papéis. O acesso efetivo deve resultar de permissões explícitas e escopo atribuído. A lista final de permissões por módulo deverá ser especificada com os respectivos domínios antes da implementação.

Não criar papel universal que conceda acesso a todos os tenants.

### 5.4 Administração VHI Labs

Operadores internos da VHI Labs pertencem a um domínio de autorização separado, com identidade, papéis, permissões e auditoria próprios.

- Um operador de plataforma não se torna membro de uma clínica.
- Acesso de suporte a dados locais/clínicos não é concedido por ser operador da plataforma.
- Ações administrativas internas devem ser justificadas e auditadas.
- Qualquer acesso excepcional a dados da clínica depende de autorização e fluxo específico, não de um bypass genérico.

## 6. Fluxo de autenticação e seleção de contexto

Fluxo esperado:

1. Usuário autentica sua identidade.
2. Backend valida estado da identidade e sessão.
3. Backend apresenta somente os tenants nos quais existe membership ativo.
4. Usuário seleciona um tenant disponível.
5. Se aplicável, seleciona uma unidade dentro daquele tenant e do seu escopo autorizado.
6. Backend emite/estabelece contexto de sessão limitado e validado.
7. Cada requisição protegida revalida membership, estado, escopo e permissão; não basta confiar no contexto selecionado anteriormente.
8. Trocar de tenant ou unidade substitui o contexto, sem herdar concessões do contexto anterior.

A lista de tenants disponíveis é uma conveniência de navegação, não uma autorização reutilizável. Toda operação deve validar novamente o acesso.

## 7. Pipeline obrigatório de autorização

Para cada operação protegida, a API deve:

1. Validar autenticação e estado da sessão.
2. Resolver a identidade autenticada a partir de credencial validada, nunca de um `user_id` livre enviado no body.
3. Resolver tenant e unidade a partir do contexto solicitado e validar sua existência/estado.
4. Confirmar que a unidade pertence ao tenant informado.
5. Buscar membership ativo da identidade/profissional no tenant.
6. Resolver concessões de papel/permissão e escopo aplicáveis.
7. Validar licença/módulo e regras do domínio, quando relevantes.
8. Aplicar filtros de tenant/unidade também na consulta ao recurso.
9. Negar por padrão se qualquer verificação falhar.
10. Registrar auditoria para ações sensíveis, administrativas, de concessão/revogação e tentativas relevantes de acesso negado.

A autorização deve ocorrer no serviço que executa a operação. Guards podem fornecer uma primeira camada, mas não substituem validação de propriedade e escopo no caso de uso/repositório.

### 7.1 Não confiar em identificadores do cliente

É proibido assumir que qualquer um destes valores prova autorização:

- `tenant_id`, `unit_id`, `professional_id` ou `membership_id` enviado pelo cliente;
- papel ou lista de permissões armazenada no estado do frontend;
- rota escondida ou botão desabilitado;
- domínio de e-mail;
- IP, hostname ou dispositivo conhecido.

IDs são seletores de contexto/recurso e precisam ser validados contra a identidade autenticada.

## 8. Contratos HTTP conceituais

Os caminhos abaixo são exemplos de contrato, não uma decisão final de nomenclatura nem implementação.

| Método | Caminho conceitual | Finalidade |
|---|---|---|
| POST | `/api/v1/auth/login` | Iniciar autenticação |
| POST | `/api/v1/auth/logout` | Encerrar sessão atual |
| POST | `/api/v1/auth/refresh` | Renovar sessão conforme política |
| GET | `/api/v1/me` | Identidade e perfil do usuário autenticado |
| GET | `/api/v1/me/tenants` | Listar tenants com membership ativo |
| GET | `/api/v1/tenants/:tenantId/units` | Listar unidades visíveis no contexto autorizado |
| GET | `/api/v1/tenants/:tenantId/memberships` | Consultar vínculos, se autorizado |
| POST | `/api/v1/tenants/:tenantId/invitations` | Convidar profissional, se autorizado |
| POST | `/api/v1/tenants/:tenantId/context` | Solicitar troca de contexto, se adotado |

Os endpoints de gestão de memberships devem separar ações de convidar, aceitar, suspender, reativar, alterar escopo e encerrar vínculo. Toda mudança deve registrar ator, tenant, alvo, estado anterior, estado novo, data/hora e motivo quando aplicável.

Não definir ainda JWT versus sessão opaca, cookies versus tokens nativos, provedor de identidade ou mecanismo de MFA. Essas decisões dependem da análise de clientes web/desktop, armazenamento seguro, revogação, recuperação e operação offline.

## 9. Estados e transições

### Identity

- `pending` → conta criada, ainda não habilitada para acesso normal.
- `active` → pode autenticar, respeitando demais controles.
- `locked` → autenticação bloqueada por política/segurança.
- `disabled` → acesso desabilitado administrativamente.
- `closed` → encerrada, mantendo registros de auditoria necessários.

### Membership

- `invited` → convite emitido, sem acesso ao tenant.
- `active` → vínculo aprovado e válido.
- `suspended` → acesso temporariamente bloqueado.
- `ended` → vínculo encerrado, sem acesso futuro.
- `revoked` → convite ou vínculo revogado, preservando histórico.

Somente membership `active` pode conceder acesso. Convite pendente não é membership ativo. Suspensão, encerramento ou revogação devem invalidar o acesso central nas próximas verificações e acionar a política de revogação/renovação de autorizações offline.

## 10. Auditoria e segurança

Registrar, no mínimo, para eventos de segurança e gestão de acesso:

- criação, ativação, bloqueio e encerramento de identidade;
- convite, aceite, suspensão, reativação e encerramento de membership;
- concessão, alteração e remoção de papéis/permissões;
- alteração de escopo de unidades;
- troca de contexto relevante e falhas de autorização;
- ações administrativas de plataforma e suporte.

Cada evento deve conter ator, ação, alvo, tenant/unidade quando aplicável, timestamp confiável, resultado e correlação da requisição. Não registrar senhas, tokens, segredos ou payload clínico em logs.

Controles mínimos:

- rate limit e proteção contra enumeração em autenticação/convites;
- política segura de sessão, rotação e revogação;
- recuperação de conta que não permita assumir identidade de outra pessoa;
- proteção contra IDOR/BOLA;
- validação de entrada e respostas sem exposição de dados de outros tenants;
- trilhas de auditoria protegidas contra alteração comum;
- segredos fora do frontend e do repositório;
- testes automatizados negativos para cada fronteira tenant/unidade.

## 11. Relação com Local Bridge e modo offline

O backend central é autoridade para provisionar identidade, memberships, permissões e autorizações offline. O Local Bridge é responsável por aplicar localmente a autorização recebida, sem depender da interface desktop.

O pacote de autorização offline deverá ser:

- assinado por mecanismo criptográfico definido em especificação própria;
- vinculado à identidade, membership, tenant, unidade, instalação e escopo;
- limitado no tempo e renovável online;
- versionado e revogável conforme política;
- validado pelo Local Bridge em cada operação offline protegida.

A duração da lease, janela de renovação, comportamento diante de relógio adulterado e tratamento de revogações offline permanecem decisões pendentes. Não implementar autorização offline indefinida nem tratar cache local do frontend como prova de permissão.

## 12. Dependências e limites entre módulos

Direção de dependências recomendada:

- `identity` não depende de tenants ou memberships para autenticar.
- `professionals` associa perfil à identity, mas não concede acesso a tenants.
- `tenants` administra pessoas jurídicas e seu ciclo de vida.
- `units` depende de tenants e não define memberships.
- `memberships` depende de identity/professionals e tenants; referencia units para escopos.
- `authorization` avalia concessões e contexto; não deve duplicar regras de domínio de cada módulo.
- Módulos de negócio dependem de contratos de autorização, não acessam diretamente tabelas internas de outros módulos.
- Integrações entre módulos ocorrem por serviços públicos de aplicação/contratos ou eventos internos versionados, evitando imports circulares.

Evitar um módulo `common` que concentre regra de negócio. O compartilhamento deve ficar restrito a primitivas técnicas realmente transversais.

## 13. Testes de aceite obrigatórios

### Isolamento entre CNPJs

- Profissional com membership ativo no Tenant A não lista, lê, altera ou enumera recursos do Tenant B.
- Conhecer o UUID de tenant, unidade, membership ou recurso de outro tenant não concede acesso.
- Dois tenants com mesma marca, endereço ou sócios permanecem isolados.
- Membership no Tenant A não cria membership no Tenant B.

### Isolamento entre unidades

- Unidade enviada no contexto pertence ao tenant validado.
- Membership restrito à Unidade A não acessa Unidade B.
- Acesso consolidado só ocorre com permissão explícita correspondente.
- Não é possível associar escopo de unidade de outro tenant.

### Estados e revogação

- Convite pendente não autentica no tenant.
- Membership suspenso, encerrado ou revogado não autoriza novas operações.
- Identidade bloqueada não inicia sessão nem mantém acesso por sessão não revogada.
- Alteração de papel/escopo passa a valer conforme política de invalidação definida.

### Papéis e contexto

- A mesma pessoa pode ter papéis diferentes em tenants diferentes.
- Trocar de tenant não carrega permissões do contexto anterior.
- Papel global no frontend não é aceito como evidência.
- Usuário sem permissão recebe negação mesmo chamando a API diretamente.

### Administração VHI Labs

- Operador interno não recebe membership clínico implícito.
- Permissões de plataforma não são aceitas como permissões de tenant.
- Ações de suporte/admin são auditadas e limitadas ao escopo concedido.

Os testes devem incluir unitários de políticas, integração com banco e E2E HTTP. O aceite exige cenários positivos e negativos; cobertura apenas de sucesso é insuficiente.

## 14. Decisões que permanecem abertas

Este contrato não escolhe antecipadamente:

- provedor/mecanismo de autenticação;
- sessão opaca ou JWT e política de refresh/revogação;
- MFA e recuperação de conta;
- ORM e estratégia de migrations;
- modelo físico de roles, permissions e grants;
- política de aprovação de convites e primeiro administrador do tenant;
- catálogo final de permissões por módulo;
- validade e revogação de autorizações offline;
- política de retenção e acesso a registros de auditoria.

Cada decisão deverá ser registrada em ADR própria, com alternativas, riscos, impacto em desktop/web/offline e plano de migração.

## 15. Critérios de revisão deste contrato

- [ ] Identity separada de Professional.
- [ ] Tenant definido como pessoa jurídica/CNPJ.
- [ ] Unidades vinculadas a um único tenant.
- [ ] Membership explícito e independente por tenant.
- [ ] Papéis e permissões escopados, sem papel global implícito.
- [ ] Administração VHI Labs separada da administração das clínicas.
- [ ] Pipeline de autorização server-side definido.
- [ ] Estados, revogação e auditoria descritos.
- [ ] Integração com Local Bridge/offline delimitada.
- [ ] Testes negativos multi-tenant e multiunidade definidos.
- [ ] Nenhum schema executável, código de autenticação ou alteração de produção incluído.
