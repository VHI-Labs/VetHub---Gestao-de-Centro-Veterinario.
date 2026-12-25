# Banco de dados do VetHub

Esta pasta é a fonte versionada da evolução do banco PostgreSQL da arquitetura própria do VetHub.

## Estrutura

- `migrations/`: alterações incrementais e ordenadas do schema.
- `schema/`: documentação do modelo atual e decisões de domínio.
- `seeds/`: dados de referência não sensíveis para desenvolvimento e testes.

## Regras

1. Nunca editar uma migration que já tenha sido aplicada em qualquer ambiente compartilhado.
2. Criar uma nova migration para cada alteração posterior, com prefixo numérico sequencial e nome em snake_case.
3. Toda migration deve ser revisada, testada em banco descartável/staging e validada antes de produção.
4. Não incluir dados reais de clientes, credenciais, tokens, dumps ou segredos em migrations/seeds.
5. Preferir constraints, índices e chaves estrangeiras explícitas; documentar decisões de tenant isolation.
6. Mudanças destrutivas exigem plano de backup, compatibilidade e rollback/forward-fix documentado.
7. O histórico aqui não prova o estado de nenhum banco remoto. Ambientes devem registrar quais migrations foram aplicadas.

## Estado inicial

A estrutura foi criada a partir da documentação e auditoria estática do repositório. O schema legado não foi recuperado nem validado contra uma instância Supabase. Portanto, **não existe ainda uma migration inicial completa do domínio**.

Antes de criar tabelas de produção, concluir o modelo de dados da nova arquitetura (tenants, unidades, usuários/identidade, permissões, fila, prontuário, estoque, financeiro e dispositivos) e revisar requisitos de LGPD, isolamento entre clínicas e operação offline.
