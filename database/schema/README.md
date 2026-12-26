# Modelo de dados

Manter aqui o modelo lógico proposto e, futuramente, o modelo físico aprovado do VetHub, incluindo:

- entidades e relacionamentos;
- estratégia multi-tenant e isolamento por clínica/unidade;
- identidade, autenticação, papéis e permissões;
- dados locais/offline, fila de sincronização e resolução de conflitos;
- retenção, auditoria, LGPD e ciclo de vida dos dados.

A documentação legada em `docs/DATABASE.md` é uma referência histórica incompleta, não uma especificação suficiente para reconstruir o banco anterior.

## Regra de isolamento jurídico

Cada pessoa jurídica é um tenant independente, identificada pelo CNPJ raiz e seus dados cadastrais. Estabelecimentos/filiais da mesma pessoa jurídica podem ser unidades do mesmo tenant mesmo quando têm números completos de CNPJ diferentes; pessoas jurídicas distintas não compartilham dados automaticamente, mesmo quando pertencem ao mesmo grupo econômico ou usam a mesma marca. Qualquer integração futura entre CNPJs depende de escolha explícita e avaliação jurídica, contratual e de proteção de dados. Consulte a seção 14 de [DOMAIN_MODEL.md](./DOMAIN_MODEL.md).


## Regra de anexos clínicos

Prontuários e atendimentos permitem fotos, mas não vídeos. Formatos documentais adicionais, como PDFs, ainda dependem de decisão. Consulte a seção 17 de [DOMAIN_MODEL.md](./DOMAIN_MODEL.md).


## Regra de auditoria clínica

Informações clínicas não podem ser apagadas nem sobrescritas sem histórico. Correções preservam versões anteriores e registram autor, data/hora e motivo. Consulte a seção 18 de [DOMAIN_MODEL.md](./DOMAIN_MODEL.md).
