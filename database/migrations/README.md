# Migrations PostgreSQL

As migrations são aplicadas em ordem crescente pelo mecanismo de migração escolhido para o backend próprio.

## Convenção

`NNNN_descricao_curta.sql`

Exemplo: `0001_create_tenant_foundation.sql`.

Cada arquivo deve:

- conter somente uma mudança lógica coesa;
- ser transacional quando o PostgreSQL permitir;
- declarar constraints e índices necessários;
- evitar depender de dados de produção;
- incluir comentários para decisões de segurança ou compatibilidade;
- ser acompanhado de testes de schema e de autorização quando aplicável.

## Estado

Nenhuma migration de domínio foi criada ainda. Não aplicar esta pasta em produção até que o modelo-alvo seja aprovado e as migrations tenham sido testadas.
