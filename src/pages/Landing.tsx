import { useEffect, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  PawPrint, ArrowRight, ClipboardList, CalendarDays, FileHeart,
  Monitor, ShieldCheck, Menu, X, Check, ChevronDown, Sparkles,
  Clock3, Users, Stethoscope, Activity
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import { getSavedUnidade } from "./UnidadeSelection"

const navigation = [
  { label: "Como funciona", id: "como-funciona" },
  { label: "Quem criou", id: "criadores" },
  { label: "Dúvidas", id: "faq" },
]

const serviceLinks = [
  { label: "Fila e atendimento", slug: "atendimento", description: "Recepção, triagem e fluxo de pacientes.", icon: ClipboardList },
  { label: "Prontuários", slug: "prontuarios", description: "Tutores, pacientes e histórico clínico.", icon: FileHeart },
  { label: "Agendamentos", slug: "agendamentos", description: "Organização da agenda da clínica.", icon: CalendarDays },
  { label: "Painéis de atendimento", slug: "paineis", description: "Chamadas e informações para telas.", icon: Monitor },
  { label: "Equipe e acessos", slug: "equipe", description: "Usuários, perfis e permissões.", icon: ShieldCheck },
  { label: "Pronto atendimento", slug: "pronto-atendimento", description: "Fluxo de atendimento clínico.", icon: Stethoscope },
  { label: "Veterinários", slug: "veterinarios", description: "Cadastro e gestão dos profissionais.", icon: Users },
  { label: "Estoque", slug: "estoque", description: "Controle de itens e materiais.", icon: ClipboardList },
  { label: "Financeiro e serviços", slug: "financeiro", description: "Recursos financeiros e serviços.", icon: Activity },
  { label: "Auditoria", slug: "auditoria", description: "Registros administrativos e rastreabilidade.", icon: ShieldCheck },
]

const creators = [
  {
    name: "Vitor Santos",
    role: "Desenvolvedor Full Stack",
    bio: "Cocriador do VetHub, com foco no desenvolvimento de sistemas web, experiência do usuário e performance.",
    photo: "/team/vitor.png",
    banner: "/team/koda.mp4",
    github: "https://github.com/vihisantos",
    portfolio: "https://vihisantos.github.io/My.Portfolio/",
    linkedin: "https://www.linkedin.com/in/vihisantos/",
  },
  {
    name: "Ingrid Brito",
    role: "Desenvolvedora Full Stack",
    bio: "Cocriadora do VetHub, contribuindo para transformar necessidades reais em soluções digitais para a rotina veterinária.",
    photo: "/team/ingrid.png",
    banner: "/team/cat.mp4",
    github: "https://github.com/IngridBrito",
    portfolio: "https://ingridbrito.github.io/ingrid-portfolio/",
    linkedin: "https://www.linkedin.com/in/ingrid-brito-5957b2333/",
  },
]

const features = [
  {
    icon: ClipboardList,
    number: "01",
    title: "Fila e atendimento",
    description: "Acompanhe a chegada dos pacientes, organize prioridades e dê visibilidade ao fluxo de atendimento.",
    tags: ["Recepção", "Triagem", "Painéis"]
  },
  {
    icon: FileHeart,
    number: "02",
    title: "Prontuários",
    description: "Tenha as informações de tutores e animais organizadas para consultar o histórico com mais facilidade.",
    tags: ["Tutores", "Pacientes", "Histórico"]
  },
  {
    icon: CalendarDays,
    number: "03",
    title: "Agendamentos",
    description: "Organize consultas e compromissos da equipe em um só lugar, com uma visão clara da rotina.",
    tags: ["Consultas", "Agenda", "Equipe"]
  },
  {
    icon: Monitor,
    number: "04",
    title: "Painéis de atendimento",
    description: "Apresente chamadas e informações da fila em telas dedicadas para a recepção e sala de espera.",
    tags: ["TV", "Chamadas", "Recepção"]
  },
  {
    icon: ShieldCheck,
    number: "05",
    title: "Gestão de acessos",
    description: "Organize o acesso da equipe de acordo com os perfis e responsabilidades cadastrados.",
    tags: ["Perfis", "Unidades", "Auditoria"]
  },
  {
    icon: Activity,
    number: "06",
    title: "Gestão da operação",
    description: "Reúna recursos administrativos para acompanhar a rotina e apoiar a organização da clínica.",
    tags: ["Indicadores", "Estoque", "Financeiro"]
  },
]

const faqs = [
  {
    question: "O VetHub precisa ser instalado?",
    answer: "Não. O VetHub é acessado pelo navegador, sem exigir a instalação de um programa tradicional no computador."
  },
  {
    question: "Posso acessar pelo celular ou tablet?",
    answer: "A interface foi construída para se adaptar a diferentes tamanhos de tela. A experiência pode variar conforme o módulo e o dispositivo."
  },
  {
    question: "Como minha equipe recebe acesso?",
    answer: "Os acessos são organizados pela administração da plataforma, com perfis e permissões definidos para cada usuário."
  },
  {
    question: "O VetHub atende mais de uma unidade?",
    answer: "A plataforma possui estrutura para empresas e unidades, permitindo organizar a operação conforme os acessos configurados."
  },
  {
    question: "Como conheço o sistema?",
    answer: "Use o botão de acesso para entrar na plataforma. Caso ainda não tenha credenciais, procure o responsável pela implantação do VetHub."
  },
]

function Brand({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${light ? "bg-white/10 text-[#c5dfc8]" : "bg-[#e7efe7] text-[#24543b]"}`}>
        <PawPrint size={21} strokeWidth={2.1} />
      </span>
      <span className="flex flex-col leading-none">
        <span className={`text-lg font-bold tracking-tight ${light ? "text-white" : "text-[#183b2b]"}`}>VetHub</span>
        <span className={`mt-1 text-[10px] font-medium tracking-[0.16em] uppercase ${light ? "text-white/45" : "text-[#66806e]"}`}>Gestão veterinária</span>
      </span>
    </span>
  )
}

function DashboardPreview() {
  const rows = [
    { name: "Paciente em atendimento", detail: "Consultório 02", status: "Em andamento", tone: "green" },
    { name: "Aguardando triagem", detail: "Recepção", status: "Aguardando", tone: "amber" },
    { name: "Próximo agendamento", detail: "Agenda do dia", status: "Confirmado", tone: "blue" },
  ]

  return (
    <div className="relative mx-auto w-full max-w-[620px]">
      <div className="absolute -inset-5 rounded-[2.5rem] bg-[#b8d0bd]/20 blur-3xl" />
      <div className="relative overflow-hidden rounded-[1.7rem] border border-[#dce6dd] bg-white shadow-[0_32px_90px_-35px_rgba(20,54,36,0.35)]">
        <div className="flex items-center justify-between border-b border-[#edf1ed] px-5 py-4">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#e9a19a]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#e9ca8b]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#9bc5a4]" />
          </div>
          <span className="rounded-full bg-[#f4f7f4] px-3 py-1.5 text-[10px] font-medium text-[#819286]">Prévia ilustrativa da plataforma</span>
          <span className="hidden text-xs text-[#8b9a8e] sm:block">VetHub</span>
        </div>
        <div className="grid min-h-[340px] grid-cols-[82px_1fr] sm:grid-cols-[150px_1fr]">
          <aside className="bg-[#183b2b] p-3 sm:p-4">
            <div className="mb-7 flex items-center justify-center gap-2 rounded-xl bg-white/10 px-2 py-3 sm:justify-start">
              <PawPrint size={17} className="text-[#b9d5bf]" />
              <span className="hidden text-xs font-semibold text-white sm:block">VetHub</span>
            </div>
            {[
              { icon: ClipboardList, label: "Atendimento", active: true },
              { icon: FileHeart, label: "Prontuários" },
              { icon: CalendarDays, label: "Agenda" },
              { icon: Users, label: "Equipe" },
            ].map((item) => (
              <div key={item.label} className={`mb-2 flex items-center justify-center gap-2 rounded-lg px-2 py-2.5 text-[10px] sm:justify-start sm:text-xs ${item.active ? "bg-white/12 text-white" : "text-white/50"}`}>
                <item.icon size={15} />
                <span className="hidden sm:block">{item.label}</span>
              </div>
            ))}
          </aside>
          <div className="bg-[#f7f9f7] p-4 sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-[#91a095]">Visão geral</p>
                <h3 className="mt-1 text-base font-bold text-[#234332] sm:text-xl">Rotina da clínica</h3>
              </div>
              <span className="rounded-lg border border-[#e5ece6] bg-white px-2.5 py-2 text-[10px] text-[#66806e]">Hoje</span>
            </div>
            <div className="mb-4 grid grid-cols-3 gap-2">
              {[
                { label: "Na fila", value: "—", icon: Clock3 },
                { label: "Agendados", value: "—", icon: CalendarDays },
                { label: "Em atendimento", value: "—", icon: Stethoscope },
              ].map((metric) => (
                <div key={metric.label} className="rounded-xl border border-[#e9efea] bg-white p-2.5 sm:p-3">
                  <metric.icon size={14} className="mb-2 text-[#73927b]" />
                  <p className="text-lg font-bold text-[#244432] sm:text-xl">{metric.value}</p>
                  <p className="text-[9px] text-[#91a095] sm:text-[10px]">{metric.label}</p>
                </div>
              ))}
            </div>
            <div className="overflow-hidden rounded-xl border border-[#e9efea] bg-white">
              <div className="border-b border-[#edf1ed] px-3 py-3 text-xs font-semibold text-[#3e5c48]">Acompanhamento</div>
              {rows.map((row) => (
                <div key={row.name} className="flex items-center justify-between gap-2 border-b border-[#f0f3f0] px-3 py-3 last:border-0">
                  <div className="min-w-0">
                    <p className="truncate text-[10px] font-semibold text-[#405b49] sm:text-xs">{row.name}</p>
                    <p className="mt-1 text-[9px] text-[#9aa69c]">{row.detail}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-1 text-[8px] font-medium sm:text-[9px] ${row.tone === "green" ? "bg-[#e9f3eb] text-[#477653]" : row.tone === "amber" ? "bg-[#fbf2df] text-[#9a793c]" : "bg-[#eaf0f8] text-[#55769d]"}`}>{row.status}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[9px] text-[#a3ada5]">Elementos demonstrativos. Os dados reais aparecem após o acesso.</p>
          </div>
        </div>
      </div>
      <div className="absolute -bottom-5 -left-4 hidden items-center gap-3 rounded-2xl border border-[#e3ebe4] bg-white px-4 py-3 shadow-xl sm:flex">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eaf2eb] text-[#3f7650]"><ShieldCheck size={18} /></span>
        <span><span className="block text-xs font-semibold text-[#294936]">Acesso organizado</span><span className="mt-1 block text-[10px] text-[#8b9a8e]">Perfis e unidades</span></span>
      </div>
    </div>
  )
}

export default function Landing() {
  const navigate = useNavigate()
  const { user, loading, role } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [servicesOpen, setServicesOpen] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    if (!loading && user) {
      if (role === "admin") navigate("/admin", { replace: true })
      else navigate(getSavedUnidade() ? "/recepcao" : "/selecionar-unidade", { replace: true })
    }
  }, [user, loading, role, navigate])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const goTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })
    setMenuOpen(false)
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f8f5]">
        <div className="flex items-center gap-3 text-sm font-medium text-[#6d8272]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#4f805c]" />
          Preparando o VetHub...
        </div>
      </div>
    )
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f8f5] text-[#1c3b2b]">
      <header className={`fixed inset-x-0 top-0 z-50 border-b transition-all duration-300 ${scrolled ? "border-[#e3eae3] bg-[#f7f8f5]/95 shadow-[0_8px_30px_-24px_rgba(24,59,43,0.3)] backdrop-blur-xl" : "border-transparent bg-[#f7f8f5]/80 backdrop-blur-md"}`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <button onClick={() => { navigate("/"); window.scrollTo({ top: 0, behavior: "smooth" }) }} aria-label="Voltar ao início"><Brand /></button>
          <nav className="hidden items-center gap-1 lg:flex">
            <div className="relative">
              <button type="button" aria-expanded={servicesOpen} onClick={() => setServicesOpen(!servicesOpen)} className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-[#42634c] transition hover:bg-[#eaf0e9]">
                Serviços <ChevronDown size={15} className={servicesOpen ? "rotate-180 transition-transform" : "transition-transform"} />
              </button>
              <AnimatePresence>
                {servicesOpen && (
                  <>
                    <button aria-label="Fechar menu de serviços" className="fixed inset-0 z-40 cursor-default" onClick={() => setServicesOpen(false)} />
                    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="absolute left-1/2 top-full z-50 mt-4 w-[min(94vw,900px)] -translate-x-1/2 rounded-3xl border border-[#e1e9e1] bg-white p-4 shadow-[0_24px_70px_-25px_rgba(24,59,43,0.28)]">
                      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                        {serviceLinks.map((service) => (
                          <button key={service.slug} onClick={() => { setServicesOpen(false); navigate(`/servicos/${service.slug}`) }} className="flex gap-3 rounded-2xl p-4 text-left transition hover:bg-[#f1f6f1]">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf1ea] text-[#477452]"><service.icon size={19} /></span>
                            <span><span className="block text-sm font-semibold text-[#294936]">{service.label}</span><span className="mt-1 block text-xs leading-5 text-[#849287]">{service.description}</span></span>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
            {navigation.map((item) => (
              <button key={item.id} onClick={() => item.id === "criadores" ? navigate("/criadores") : goTo(item.id)} className="rounded-full px-4 py-2 text-sm font-medium text-[#6e8273] transition hover:bg-[#eaf0e9] hover:text-[#244b34]">{item.label}</button>
            ))}
          </nav>
          <div className="hidden items-center gap-3 lg:flex">
            <button onClick={() => navigate("/login")} className="inline-flex items-center gap-2 rounded-full bg-[#204b34] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#204b34]/15 transition hover:-translate-y-0.5 hover:bg-[#173c29]">Entrar na plataforma <ArrowRight size={16} /></button>
          </div>
          <div className="flex items-center gap-2 lg:hidden">
            <button onClick={() => setMenuOpen(true)} aria-label="Abrir menu" className="flex h-10 w-10 items-center justify-center rounded-full border border-[#dce6dd] text-[#315b40]"><Menu size={19} /></button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.button aria-label="Fechar menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenuOpen(false)} className="fixed inset-0 z-[60] bg-[#10291d]/35 backdrop-blur-sm" />
            <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 28, stiffness: 280 }} className="fixed right-0 top-0 z-[70] flex h-full w-[min(86vw,360px)] flex-col bg-[#f7f8f5] p-6 shadow-2xl">
              <div className="flex items-center justify-between"><Brand /><button onClick={() => setMenuOpen(false)} aria-label="Fechar menu" className="flex h-10 w-10 items-center justify-center rounded-full bg-[#eaf0e9]"><X size={18} /></button></div>
              <nav className="mt-10 flex flex-col gap-2 overflow-y-auto">
                <p className="px-4 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#91a095]">Serviços</p>
                {serviceLinks.map((service) => <button key={service.slug} onClick={() => { setMenuOpen(false); navigate(`/servicos/${service.slug}`) }} className="flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold text-[#42634c] hover:bg-[#eaf0e9]"><service.icon size={17} />{service.label}<ArrowRight size={14} className="ml-auto opacity-50" /></button>)}
                <div className="my-3 border-t border-[#e2e9e1]" />
                {navigation.map((item) => <button key={item.id} onClick={() => { setMenuOpen(false); if (item.id === "criadores") { navigate("/criadores"); } else { goTo(item.id); } }} className="rounded-xl px-4 py-3 text-left text-sm font-semibold text-[#42634c] hover:bg-[#eaf0e9]">{item.label}</button>)}
              </nav>
              <button onClick={() => navigate("/login")} className="mt-auto flex items-center justify-center gap-2 rounded-full bg-[#204b34] px-5 py-4 text-sm font-semibold text-white">Acessar plataforma <ArrowRight size={16} /></button>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <section className="relative px-5 pb-24 pt-36 sm:px-8 sm:pb-32 sm:pt-44">
        <div className="pointer-events-none absolute -right-40 top-20 h-[520px] w-[520px] rounded-full bg-[#dceadd]/60 blur-3xl" />
        <div className="pointer-events-none absolute -left-40 bottom-0 h-[420px] w-[420px] rounded-full bg-[#e9eee4] blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-16 lg:grid-cols-[0.9fr_1.1fr]">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#dce7dc] bg-white/75 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#55755e] shadow-sm">
              <Sparkles size={14} /> Organização para a rotina veterinária
            </div>
            <h1 className="max-w-2xl text-5xl font-semibold leading-[1.04] tracking-[-0.055em] text-[#183b2b] sm:text-6xl xl:text-[4.6rem]">
              Mais clareza para cuidar. <span className="text-[#6c9272]">Mais controle para gerir.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-[#718276] sm:text-lg">
              O VetHub reúne ferramentas para organizar atendimentos, prontuários, agendamentos e a gestão da clínica em uma experiência integrada.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <button onClick={() => navigate("/login")} className="inline-flex items-center justify-center gap-3 rounded-full bg-[#204b34] px-7 py-4 text-sm font-semibold text-white shadow-xl shadow-[#204b34]/15 transition hover:-translate-y-1 hover:bg-[#173c29]">
                Entrar na plataforma <ArrowRight size={17} />
              </button>
              <button onClick={() => navigate("/servicos/atendimento")} className="inline-flex items-center justify-center gap-2 rounded-full border border-[#d8e3d9] bg-white/70 px-7 py-4 text-sm font-semibold text-[#42634c] transition hover:border-[#9bb5a0] hover:bg-white">
                Conhecer serviços <ArrowRight size={16} />
              </button>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[#e2e9e1] pt-6 text-xs font-medium text-[#819184]">
              <span className="inline-flex items-center gap-2"><Check size={14} className="text-[#63916b]" /> Acesso pelo navegador</span>
              <span className="inline-flex items-center gap-2"><Check size={14} className="text-[#63916b]" /> Gestão por perfis</span>
              <span className="inline-flex items-center gap-2"><Check size={14} className="text-[#63916b]" /> Visão por unidade</span>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 28, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.8, delay: 0.15 }}>
            <DashboardPreview />
          </motion.div>
        </div>
      </section>

      <section id="funcionalidades" className="scroll-mt-28 bg-white px-5 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-7xl">
          <div className="mb-14 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#729078]">O que você encontra</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-[#1d402d] sm:text-5xl">Uma rotina mais organizada, do primeiro contato à gestão.</h2>
            <p className="mt-5 max-w-xl text-sm leading-7 text-[#819085] sm:text-base">Recursos conectados para reduzir a dispersão de informações e dar mais visibilidade ao trabalho da equipe.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {features.map((feature, index) => (
              <motion.article key={feature.number} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.45, delay: (index % 3) * 0.06 }} className="group rounded-[1.6rem] border border-[#e8eee8] bg-[#fbfcfa] p-7 transition duration-300 hover:-translate-y-1 hover:border-[#cbdccc] hover:bg-white hover:shadow-[0_24px_60px_-42px_rgba(24,59,43,0.35)]">
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eaf1ea] text-[#477452] transition group-hover:bg-[#204b34] group-hover:text-white"><feature.icon size={21} /></span>
                  <span className="text-xs font-semibold tracking-[0.18em] text-[#b3c0b4]">{feature.number}</span>
                </div>
                <h3 className="mt-7 text-lg font-semibold text-[#254633]">{feature.title}</h3>
                <p className="mt-3 min-h-[72px] text-sm leading-6 text-[#829087]">{feature.description}</p>
                <div className="mt-6 flex flex-wrap gap-2">{feature.tags.map((tag) => <span key={tag} className="rounded-full bg-[#eff4ef] px-3 py-1.5 text-[10px] font-medium text-[#6f8874]">{tag}</span>)}</div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <section id="como-funciona" className="scroll-mt-28 bg-[#f7f8f5] px-5 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#729078]">Como funciona</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-[#1d402d] sm:text-5xl">
              Da organização ao atendimento, <span className="text-[#6c9272]">tudo começa com clareza.</span>
            </h2>
            <p className="mt-5 text-sm leading-7 text-[#819085] sm:text-base">
              O VetHub reúne etapas importantes da rotina veterinária em um só ambiente. Veja como os recursos se conectam no dia a dia.
            </p>
          </div>

          <div className="relative mt-16 grid gap-5 lg:grid-cols-3">
            <div className="pointer-events-none absolute left-[16.5%] right-[16.5%] top-10 hidden h-px bg-[#d5e2d5] lg:block" />
            {[
              {
                number: "01",
                icon: Users,
                title: "Organize sua unidade",
                description: "Estruture os acessos da equipe e mantenha os profissionais organizados conforme seus perfis e responsabilidades.",
                detail: "Equipe e permissões",
                slug: "equipe",
              },
              {
                number: "02",
                icon: ClipboardList,
                title: "Gerencie os atendimentos",
                description: "Acompanhe a rotina de atendimento e consulte os recursos de prontuários e agendamentos em seus fluxos de trabalho.",
                detail: "Atendimento, prontuários e agenda",
                slug: "atendimento",
              },
              {
                number: "03",
                icon: Activity,
                title: "Acompanhe a operação",
                description: "Use os painéis e recursos administrativos disponíveis para ter mais visibilidade sobre o funcionamento da unidade.",
                detail: "Painéis e gestão",
                slug: "paineis",
              },
            ].map((step, index) => (
              <motion.article
                key={step.number}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="relative rounded-[1.7rem] border border-[#e3ebe3] bg-white p-7 shadow-[0_18px_50px_-42px_rgba(24,59,43,0.35)] sm:p-8"
              >
                <div className="relative z-10 flex items-center justify-between">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl border-[5px] border-[#f7f8f5] bg-[#eaf1ea] text-[#477452]">
                    <step.icon size={22} />
                  </span>
                  <span className="text-xs font-bold tracking-[0.2em] text-[#a7b8a9]">{step.number}</span>
                </div>
                <h3 className="mt-8 text-xl font-semibold text-[#254633]">{step.title}</h3>
                <p className="mt-3 min-h-[96px] text-sm leading-7 text-[#829087]">{step.description}</p>
                <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#edf1ed] pt-5">
                  <span className="text-xs font-semibold text-[#6f8874]">{step.detail}</span>
                  <button
                    onClick={() => navigate(`/servicos/${step.slug}`)}
                    aria-label={`Conhecer ${step.title}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#edf4ed] text-[#477452] transition hover:bg-[#204b34] hover:text-white"
                  >
                    <ArrowRight size={16} />
                  </button>
                </div>
              </motion.article>
            ))}
          </div>

          <div className="mt-10 flex justify-center">
            <button
              onClick={() => navigate("/servicos/atendimento")}
              className="inline-flex items-center gap-2 rounded-full border border-[#d8e3d9] bg-white px-6 py-3.5 text-sm font-semibold text-[#42634c] transition hover:-translate-y-0.5 hover:border-[#9bb5a0] hover:shadow-md"
            >
              Explorar todos os recursos <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </section>

      <section id="precos" className="scroll-mt-28 bg-[#f0f4ef] px-5 py-24 sm:px-8 sm:py-28">
        <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#729078]">Uma plataforma conectada</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-[#1d402d] sm:text-4xl">Informação organizada para decisões mais simples.</h2>
            <p className="mt-5 text-sm leading-7 text-[#77877b]">A proposta do VetHub é aproximar as etapas da operação em um ambiente único, com navegação clara e recursos que acompanham a rotina da equipe.</p>
            <button onClick={() => navigate("/login")} className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#315d3e] transition hover:gap-3">Acessar plataforma <ArrowRight size={16} /></button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { icon: ClipboardList, title: "Fluxo de atendimento", text: "Acompanhe etapas e prioridades da rotina." },
              { icon: FileHeart, title: "Histórico do paciente", text: "Consulte informações reunidas no prontuário." },
              { icon: CalendarDays, title: "Organização da agenda", text: "Visualize os compromissos da equipe." },
              { icon: ShieldCheck, title: "Acesso por responsabilidade", text: "Cada perfil acessa os recursos permitidos." },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-[#e1e9e0] bg-white/80 p-5">
                <item.icon size={19} className="text-[#62856a]" />
                <h3 className="mt-4 text-sm font-semibold text-[#34523d]">{item.title}</h3>
                <p className="mt-2 text-xs leading-5 text-[#879489]">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="criadores" className="scroll-mt-28 bg-[#183b2b] px-5 py-24 text-white sm:px-8 sm:py-28">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#a9c6ae]">Por trás do VetHub</p>
              <h2 className="mt-5 text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">Duas pessoas. Uma ideia construída em conjunto.</h2>
              <p className="mt-5 text-sm leading-7 text-white/65">O VetHub é um projeto da VHI Labs, criado e desenvolvido em parceria por Vitor Santos e Ingrid Brito.</p>
            </div>
            <button onClick={() => navigate("/criadores")} className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 md:self-auto">Conheça os criadores <ArrowRight size={16} /></button>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {creators.map((creator) => (
              <article key={creator.name} className="overflow-hidden rounded-[1.8rem] border border-white/10 bg-white/[0.06]">
                <div className="relative h-36 overflow-hidden sm:h-44">
                  <video autoPlay loop muted playsInline aria-label={`Banner de ${creator.name}`} className="h-full w-full object-cover">
                    <source src={creator.banner} type="video/mp4" />
                  </video>
                  <div className="absolute inset-0 bg-gradient-to-t from-[#102d20]/75 via-transparent to-transparent" />
                </div>
                <div className="relative px-6 pb-7 sm:px-8">
                  <img src={creator.photo} alt={creator.name} loading="lazy" className="-mt-14 h-28 w-28 rounded-2xl border-4 border-[#183b2b] object-cover shadow-xl" />
                  <h3 className="mt-5 text-xl font-semibold">{creator.name}</h3>
                  <p className="mt-1 text-sm font-medium text-[#b9d5bf]">{creator.role}</p>
                  <p className="mt-4 max-w-lg text-sm leading-7 text-white/60">{creator.bio}</p>
                  <div className="mt-5 flex flex-wrap gap-4 text-xs font-semibold text-[#c7dfca]">
                    <a href={creator.portfolio} target="_blank" rel="noreferrer" className="transition hover:text-white">Portfólio</a>
                    <a href={creator.github} target="_blank" rel="noreferrer" className="transition hover:text-white">GitHub</a>
                    <a href={creator.linkedin} target="_blank" rel="noreferrer" className="transition hover:text-white">LinkedIn</a>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <div className="mt-10 flex items-center gap-3 border-t border-white/15 pt-7 text-xs font-semibold text-[#c2d9c6]"><PawPrint size={18} /> VetHub — uma criação da VHI Labs</div>
        </div>
      </section>

      <section id="faq" className="scroll-mt-28 bg-white px-5 py-24 sm:px-8 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.75fr_1.25fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#729078]">Perguntas frequentes</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-[#1d402d] sm:text-4xl">Ficou com alguma dúvida?</h2>
            <p className="mt-4 text-sm leading-7 text-[#819085]">Veja algumas informações sobre o acesso e o funcionamento da plataforma.</p>
          </div>
          <div className="space-y-3">
            {faqs.map((faq, index) => (
              <div key={faq.question} className="overflow-hidden rounded-2xl border border-[#e6ece6] bg-[#fbfcfa]">
                <button aria-expanded={openFaq === index} onClick={() => setOpenFaq(openFaq === index ? null : index)} className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left text-sm font-semibold text-[#36543e]">
                  {faq.question}<ChevronDown size={17} className={`shrink-0 transition-transform ${openFaq === index ? "rotate-180" : ""}`} />
                </button>
                <AnimatePresence initial={false}>
                  {openFaq === index && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><p className="px-5 pb-5 text-sm leading-6 text-[#819085]">{faq.answer}</p></motion.div>}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="contato" className="scroll-mt-28 bg-[#f0f4ef] px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 rounded-[2rem] bg-[#e4ede4] p-8 sm:p-12 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#66866d]">Pronto para começar?</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-[#1d402d] sm:text-4xl">Sua equipe pode cuidar da rotina com mais clareza.</h2>
            <p className="mt-4 text-sm leading-7 text-[#77877b]">Acesse o VetHub com as credenciais disponibilizadas pela administração da sua organização.</p>
          </div>
          <button onClick={() => navigate("/login")} className="inline-flex shrink-0 items-center gap-3 rounded-full bg-[#204b34] px-7 py-4 text-sm font-semibold text-white shadow-lg shadow-[#204b34]/15 transition hover:-translate-y-1 hover:bg-[#173c29]">Entrar na plataforma <ArrowRight size={17} /></button>
        </div>
      </section>

      <footer className="bg-[#102d20] px-5 py-10 text-white sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 sm:flex-row sm:items-center">
          <div><Brand light /><p className="mt-4 max-w-sm text-xs leading-6 text-white/40">Gestão veterinária com mais organização, clareza e cuidado.</p></div>
          <div className="flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-white/55">
            {serviceLinks.slice(0, 3).map((item) => <button key={item.slug} onClick={() => navigate(`/servicos/${item.slug}`)} className="transition hover:text-white">{item.label}</button>)}{navigation.map((item) => <button key={item.id} onClick={() => item.id === "criadores" ? navigate("/criadores") : goTo(item.id)} className="transition hover:text-white">{item.label}</button>)}
            <button onClick={() => goTo("contato")} className="transition hover:text-white">Acesso</button>
          </div>
        </div>
        <div className="mx-auto mt-9 flex max-w-7xl flex-col gap-2 border-t border-white/10 pt-6 text-[10px] text-white/30 sm:flex-row sm:justify-between"><span>© {new Date().getFullYear()} VetHub. Todos os direitos reservados.</span><span>Uma plataforma VHI Labs</span></div>
      </footer>
    </main>
  )
}
