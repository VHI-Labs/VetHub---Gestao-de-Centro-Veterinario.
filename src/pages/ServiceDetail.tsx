import { useEffect } from "react"
import { Link, Navigate, useParams } from "react-router-dom"
import { ArrowLeft, ArrowRight, PawPrint, ClipboardList, FileHeart, CalendarDays, Monitor, ShieldCheck, Activity, CheckCircle2, Stethoscope, Users } from "lucide-react"

const services = {
  atendimento: {
    number: "01",
    title: "Fila e atendimento",
    eyebrow: "Organização da recepção",
    description: "Organize a chegada dos pacientes, acompanhe a triagem e dê mais clareza ao fluxo de atendimento da clínica.",
    details: [
      ["Recepção organizada", "Tenha uma visão do fluxo de chegada e dos pacientes que aguardam atendimento."],
      ["Triagem", "Registre e acompanhe a etapa de triagem antes do atendimento."],
      ["Painéis de chamada", "Leve informações de chamada para as telas da recepção e da sala de espera."]
    ],
    route: "/recepcao",
    cta: "Conhecer o acesso"
  },
  prontuarios: {
    number: "02",
    title: "Prontuários",
    eyebrow: "Histórico de tutores e pacientes",
    description: "Mantenha os dados de tutores e animais organizados e consulte as informações registradas ao longo do relacionamento com a clínica.",
    details: [
      ["Cadastro de tutores", "Consulte e organize os dados das pessoas responsáveis pelos animais."],
      ["Cadastro de pacientes", "Mantenha os animais vinculados aos seus tutores."],
      ["Histórico centralizado", "Acesse os registros disponíveis do paciente em um só fluxo."]
    ],
    route: "/prontuario",
    cta: "Acessar prontuários"
  },
  agendamentos: {
    number: "03",
    title: "Agendamentos",
    eyebrow: "Agenda da clínica",
    description: "Organize os compromissos da clínica em uma área dedicada e facilite a visualização da rotina da equipe.",
    details: [
      ["Agenda organizada", "Consulte os compromissos cadastrados para a unidade."],
      ["Rotina da equipe", "Tenha uma referência comum para acompanhar os horários."],
      ["Acesso integrado", "Entre na plataforma para visualizar os dados reais da sua organização."]
    ],
    route: "/agendamentos",
    cta: "Acessar agendamentos"
  },
  paineis: {
    number: "04",
    title: "Painéis de atendimento",
    eyebrow: "Comunicação na sala de espera",
    description: "Exiba as chamadas e informações da fila em telas dedicadas, ajudando tutores a acompanhar o atendimento.",
    details: [
      ["Painéis dedicados", "Acesse as opções de painel para os ambientes da clínica."],
      ["Chamada de pacientes", "Dê visibilidade às chamadas realizadas pela equipe."],
      ["Experiência da recepção", "Mantenha as informações importantes visíveis na sala de espera."]
    ],
    route: "/selecionar-tv",
    cta: "Acessar painéis"
  },
  equipe: {
    number: "05",
    title: "Equipe e acessos",
    eyebrow: "Organização de usuários",
    description: "Estruture o acesso à plataforma de acordo com os perfis e as responsabilidades de cada pessoa da organização.",
    details: [
      ["Perfis de acesso", "As permissões determinam quais áreas cada usuário pode acessar."],
      ["Empresas e unidades", "Organize a estrutura da operação e os acessos associados."],
      ["Administração", "A gestão de usuários é realizada por pessoas com permissão administrativa."]
    ],
    route: "/admin",
    cta: "Acessar administração"
  },
  "pronto-atendimento": {
    number: "06",
    title: "Pronto atendimento",
    eyebrow: "Fluxo de atendimento clínico",
    description: "Acompanhe o fluxo de atendimento clínico em uma área dedicada, integrada ao restante da operação.",
    details: [
      ["Acompanhamento do atendimento", "Acesse a área de pronto atendimento conforme as permissões do seu perfil."],
      ["Continuidade do fluxo", "Mantenha a rotina de atendimento conectada à recepção."],
      ["Acesso integrado", "Os dados exibidos dependem da unidade e das permissões configuradas."]
    ],
    route: "/pronto-atendimento",
    cta: "Acessar plataforma"
  },
  veterinarios: {
    number: "07",
    title: "Gestão de veterinários",
    eyebrow: "Profissionais da clínica",
    description: "Organize as informações dos profissionais veterinários vinculados à operação da clínica.",
    details: [
      ["Cadastro profissional", "Consulte e organize os profissionais cadastrados."],
      ["Organização da equipe", "Mantenha as informações profissionais em um espaço dedicado."],
      ["Acesso por plano", "A disponibilidade do módulo depende das permissões e do plano da organização."]
    ],
    route: "/veterinarios",
    cta: "Acessar plataforma"
  },
  estoque: {
    number: "08",
    title: "Gestão de estoque",
    eyebrow: "Materiais e itens",
    description: "Apoie a organização dos itens e materiais utilizados na rotina da clínica.",
    details: [
      ["Itens organizados", "Consulte os registros de estoque disponíveis para sua unidade."],
      ["Rotina administrativa", "Centralize o acompanhamento dos materiais no módulo dedicado."],
      ["Acesso por plano", "A disponibilidade do módulo depende das permissões e do plano da organização."]
    ],
    route: "/estoque",
    cta: "Acessar plataforma"
  },
  financeiro: {
    number: "09",
    title: "Financeiro e serviços",
    eyebrow: "Gestão administrativa",
    description: "Acesse as áreas financeiras e os cadastros de serviços disponibilizados para a sua organização.",
    details: [
      ["Área financeira", "Consulte os recursos financeiros disponíveis no sistema."],
      ["Cadastro de serviços", "Organize os serviços cadastrados pela organização."],
      ["Acesso controlado", "O acesso depende das permissões e da configuração da organização."]
    ],
    route: "/financeiro",
    cta: "Acessar plataforma"
  },
  auditoria: {
    number: "10",
    title: "Auditoria",
    eyebrow: "Rastreabilidade administrativa",
    description: "Consulte os registros de auditoria disponíveis para acompanhar ações administrativas na plataforma.",
    details: [
      ["Registros de atividade", "Consulte os eventos registrados pelo sistema."],
      ["Acompanhamento administrativo", "Apoie a análise de atividades relevantes da organização."],
      ["Acesso restrito", "O módulo é destinado a perfis com permissão administrativa."]
    ],
    route: "/admin/auditoria",
    cta: "Acessar plataforma"
  }
} as const

export default function ServiceDetail() {
  const { slug } = useParams()
  const service = slug ? services[slug as keyof typeof services] : undefined

  useEffect(() => {
    if (service) document.title = `${service.title} | VetHub`
    return () => { document.title = "VetHub | Gestão veterinária" }
  }, [service])

  if (!service) return <Navigate to="/" replace />

  const icons = [ClipboardList, FileHeart, CalendarDays, Monitor, ShieldCheck, Activity, Stethoscope, Users, ClipboardList, Activity]
  const Icon = icons[Number(service.number) - 1] ?? PawPrint

  return (
    <main className="min-h-screen bg-[#f7f8f5] text-[#1c3b2b]">
      <header className="sticky top-0 z-40 border-b border-[#e3eae3] bg-[#f7f8f5]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link to="/" aria-label="VetHub - página inicial" className="inline-flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#e7efe7] text-[#24543b]"><PawPrint size={21} /></span>
            <span><span className="block text-lg font-bold tracking-tight text-[#183b2b]">VetHub</span><span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.16em] text-[#66806e]">Gestão veterinária</span></span>
          </Link>
          <nav className="flex items-center gap-3">
            <Link to="/" className="hidden items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-[#55705c] transition hover:bg-[#eaf0e9] sm:inline-flex"><ArrowLeft size={15} /> Início</Link>
            <Link to="/login" className="inline-flex items-center gap-2 rounded-full bg-[#204b34] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#173c29]">Entrar na plataforma <ArrowRight size={15} /></Link>
          </nav>
        </div>
      </header>

      <section className="relative overflow-hidden px-5 pb-20 pt-16 sm:px-8 sm:pb-28 sm:pt-24">
        <div className="pointer-events-none absolute -right-36 top-0 h-[440px] w-[440px] rounded-full bg-[#dceadd]/70 blur-3xl" />
        <div className="relative mx-auto max-w-7xl">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-[#718276] transition hover:text-[#204b34]"><ArrowLeft size={15} /> Voltar para o VetHub</Link>
          <div className="mt-14 grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-[#dce7dc] bg-white/75 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.15em] text-[#55755e]"><span>{service.number}</span><span className="h-1 w-1 rounded-full bg-[#8da991]" />{service.eyebrow}</p>
              <h1 className="mt-7 max-w-3xl text-5xl font-semibold leading-[1.04] tracking-[-0.055em] text-[#183b2b] sm:text-6xl">{service.title}<span className="text-[#6c9272]">.</span></h1>
              <p className="mt-7 max-w-2xl text-base leading-8 text-[#718276] sm:text-lg">{service.description}</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link to="/login" state={{ from: service.route }} className="inline-flex items-center gap-3 rounded-full bg-[#204b34] px-7 py-4 text-sm font-semibold text-white shadow-xl shadow-[#204b34]/15 transition hover:-translate-y-0.5 hover:bg-[#173c29]">{service.cta}<ArrowRight size={16} /></Link>
                <Link to="/" className="inline-flex items-center gap-2 rounded-full border border-[#d8e3d9] bg-white/80 px-7 py-4 text-sm font-semibold text-[#42634c] transition hover:bg-white">Conhecer o VetHub</Link>
              </div>
            </div>
            <div className="rounded-[2rem] border border-[#e1e9e1] bg-white p-7 shadow-[0_32px_90px_-45px_rgba(20,54,36,0.32)] sm:p-10">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eaf1ea] text-[#477452]"><Icon size={29} /></div>
              <p className="mt-8 text-xs font-bold uppercase tracking-[0.18em] text-[#8aa08e]">VetHub • {service.number}</p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-[#254633]">Uma experiência integrada para a rotina.</h2>
              <p className="mt-4 text-sm leading-7 text-[#829087]">Acesse a plataforma com as credenciais da sua organização para consultar os recursos e dados disponíveis para o seu perfil.</p>
              <div className="mt-7 border-t border-[#edf1ed] pt-6 text-xs font-medium text-[#6d8272]"><span className="inline-flex items-center gap-2"><CheckCircle2 size={15} className="text-[#63916b]" /> Acesso protegido por autenticação</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#729078]">O que este módulo oferece</p>
          <h2 className="mt-4 max-w-2xl text-3xl font-semibold tracking-tight text-[#1d402d] sm:text-4xl">Recursos para trabalhar com mais clareza.</h2>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {service.details.map(([title, description]) => (
              <article key={title} className="rounded-[1.6rem] border border-[#e8eee8] bg-[#fbfcfa] p-7">
                <CheckCircle2 size={20} className="text-[#6b9272]" />
                <h3 className="mt-6 text-lg font-semibold text-[#254633]">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-[#829087]">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#183b2b] px-5 py-16 text-white sm:px-8 sm:py-20">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-7 sm:flex-row sm:items-center">
          <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#a9c6ae]">Continue no VetHub</p><h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">Acesse os recursos da sua organização.</h2></div>
          <Link to="/login" state={{ from: service.route }} className="inline-flex shrink-0 items-center gap-3 rounded-full bg-white px-7 py-4 text-sm font-semibold text-[#204b34] transition hover:-translate-y-0.5 hover:bg-[#edf4ed]">Entrar na plataforma <ArrowRight size={16} /></Link>
        </div>
      </section>
    </main>
  )
}
