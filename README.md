<div align="center">

# VetHub

### Plataforma de gestão para clínicas e hospitais veterinários

Organização do atendimento veterinário em uma única plataforma, com recursos para recepção, triagem, fila de espera, prontuários, agendamentos e administração da clínica.

[Aplicação](https://vet-hub-gestao-de-centro-veterinari.vercel.app) · [Repositório](https://github.com/VHI-Labs/VetHub---Gestao-de-Centro-Veterinario.)

</div>

---

## Visão geral

O **VetHub** é um projeto da VHI Labs voltado à gestão da rotina de clínicas e hospitais veterinários. A proposta é conectar os principais processos operacionais da clínica, reduzir tarefas manuais e oferecer uma experiência consistente para equipes de recepção, profissionais veterinários e administração.

O projeto está em evolução. Este repositório contém a aplicação web atual e a documentação das decisões técnicas e da arquitetura planejada para as próximas etapas.

## Funcionalidades da aplicação

- **Fila de espera e triagem:** organização dos atendimentos por prioridade e acompanhamento da fila.
- **Recepção:** registro e encaminhamento de chegadas.
- **Prontuários:** organização dos dados de tutores, pacientes e registros clínicos disponíveis na aplicação.
- **Agendamentos:** gerenciamento de consultas e procedimentos.
- **Painéis de TV:** visualização da fila de atendimento em telas da clínica.
- **Estoque:** controle de itens e movimentações.
- **Financeiro:** gestão de serviços, faturas e pagamentos.
- **Administração:** gerenciamento de usuários, empresas e unidades, conforme os recursos implementados.

A disponibilidade e o comportamento de cada módulo dependem da versão implantada e das permissões configuradas.

## Tecnologias

| Tecnologia | Utilização |
|:---|:---|
| React 18 | Interface da aplicação |
| TypeScript | Tipagem e desenvolvimento |
| Vite 6 | Ferramentas de desenvolvimento e build |
| Tailwind CSS | Estilização |
| Zustand | Gerenciamento de estado |
| Supabase JS | Integração utilizada pela aplicação web atual |
| React Router | Navegação |
| Framer Motion | Animações e transições |
| Lucide React | Ícones |
| jsPDF | Geração de documentos PDF |

> **Nota sobre a arquitetura:** a aplicação web atual ainda utiliza integrações com Supabase. A evolução para uma infraestrutura própria, com aplicativo Windows, serviço local (Local Bridge), armazenamento SQLite e sincronização, está documentada como direção arquitetural. Esses componentes não devem ser considerados disponíveis até que sejam implementados e validados.

## Arquitetura em evolução

A evolução técnica do VetHub está organizada em torno dos seguintes objetivos:

- Aplicação Windows para uso nas estações de trabalho da clínica.
- Serviço local responsável pela comunicação entre computadores e dispositivos da rede interna.
- Operação assistencial local mesmo durante indisponibilidade da internet.
- Armazenamento operacional local com SQLite e sincronização controlada.
- Painel administrativo central para gestão de clínicas, unidades, usuários, licenças e configurações.
- Isolamento de dados entre pessoas jurídicas, com permissões independentes por clínica.

A operação offline da primeira versão possui escopo definido em documentação, mas depende da implementação e dos testes correspondentes.

## Estrutura do projeto

A aplicação web está organizada principalmente em:

```text
src/
├── components/    # Componentes reutilizáveis
├── context/       # Contextos da aplicação
├── core/          # Regras e serviços de domínio
├── hooks/         # Hooks React
├── pages/         # Páginas e módulos
├── store/         # Estado global
├── styles/        # Estilos
├── test/          # Configuração e utilitários de teste
├── App.tsx        # Rotas e composição principal
└── main.tsx       # Ponto de entrada
```

## Requisitos para desenvolvimento

- Node.js 18 ou superior
- npm
- Acesso às variáveis de ambiente necessárias para a aplicação web atual

## Como executar

Clone o repositório:

```bash
git clone "https://github.com/VHI-Labs/VetHub---Gestao-de-Centro-Veterinario..git"
cd "VetHub---Gestao-de-Centro-Veterinario."
```

Instale as dependências:

```bash
npm install
```

Configure as variáveis de ambiente copiando o arquivo de exemplo:

```bash
cp .env.example .env
```

Preencha os valores necessários para a integração Supabase da aplicação web atual e inicie o ambiente:

```bash
npm run dev
```

## Scripts

| Comando | Descrição |
|:---|:---|
| `npm run dev` | Inicia o servidor de desenvolvimento |
| `npm run build` | Gera a versão de produção |
| `npm run preview` | Executa uma prévia do build |
| `npm run lint` | Executa as verificações estáticas configuradas |
| `npm run test` | Executa os testes em modo watch |
| `npm run test:run` | Executa os testes uma vez |
| `npm run test:coverage` | Executa os testes com relatório de cobertura |

## Documentação

As decisões de produto, arquitetura e migração são mantidas no diretório `docs/`. Entre os documentos relevantes estão:

- `docs/MIGRATION_AUDIT.md`: auditoria da aplicação atual e pontos de atenção para a evolução arquitetural.
- `docs/DATABASE.md`: histórico e referências relacionadas à camada de dados.
- `docs/OFFLINE_FIRST_V1.md`: escopo e requisitos definidos para a operação offline da primeira versão.
- `docs/DOMAIN_MODEL.md`: decisões sobre entidades, unidades, isolamento e regras de domínio, quando disponíveis na branch principal.

Consulte os documentos antes de implementar mudanças que afetem dados, permissões, sincronização ou isolamento entre clínicas.

## Implantação

A aplicação web atual possui configuração de implantação na [Vercel](https://vercel.com/). O processo depende das variáveis de ambiente configuradas no projeto de hospedagem.

A implantação web não representa, por si só, a entrega do aplicativo Windows ou da arquitetura local planejada.

## Equipe

<div align="center">
  <table>
    <tr>
      <td align="center">
        <a href="https://github.com/vihisantos">
          <img src="./public/team/vitor.png" alt="Foto de Vitor Santos" width="112" style="border-radius:50%; object-fit:cover" />
          <br />
          <strong>Vitor Santos</strong>
          <br />
          <sub>Desenvolvimento Full Stack</sub>
        </a>
      </td>
      <td align="center">
        <a href="https://github.com/IngridBrito">
          <img src="./public/team/ingrid.png" alt="Foto de Ingrid Brito" width="112" style="border-radius:50%; object-fit:cover" />
          <br />
          <strong>Ingrid Brito</strong>
          <br />
          <sub>Desenvolvimento Full Stack</sub>
        </a>
      </td>
    </tr>
  </table>
</div>

---

<div align="center">
  <sub>VetHub · VHI Labs · © 2026</sub>
</div>
