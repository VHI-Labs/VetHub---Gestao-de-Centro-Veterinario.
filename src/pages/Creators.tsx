import { Link } from "react-router-dom"
import { ArrowLeft, ArrowRight, PawPrint, Github, Linkedin, Globe, HeartHandshake } from "lucide-react"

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

export default function Creators() {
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

      <section className="relative overflow-hidden bg-[#183b2b] px-5 py-20 text-white sm:px-8 sm:py-28">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[560px] w-[560px] rounded-full bg-[#719878]/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-white/65 transition hover:text-white"><ArrowLeft size={15} /> Voltar para o VetHub</Link>
          <div className="mt-16 max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#c2d9c6]"><HeartHandshake size={14} /> VHI Labs</p>
            <h1 className="mt-7 text-5xl font-semibold leading-[1.04] tracking-[-0.055em] sm:text-7xl">Feito por pessoas que acreditam em boas ideias<span className="text-[#9fc5a5]">.</span></h1>
            <p className="mt-7 max-w-2xl text-base leading-8 text-white/65 sm:text-lg">O VetHub nasceu da colaboração entre Vitor Santos e Ingrid Brito, dentro da VHI Labs. Esta é a história de quem está por trás da plataforma e constrói sua evolução.</p>
          </div>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#729078]">Os criadores</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-[#1d402d] sm:text-4xl">Duas trajetórias, uma construção em conjunto.</h2>
            <p className="mt-4 text-sm leading-7 text-[#819085]">Conheça os desenvolvedores responsáveis pela criação do VetHub. Cada perfil mantém seus próprios canais e portfólio.</p>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            {creators.map((creator, index) => (
              <article key={creator.name} className="overflow-hidden rounded-[2rem] border border-[#e2eae2] bg-white shadow-[0_24px_70px_-48px_rgba(20,54,36,0.35)]">
                <div className="relative h-48 overflow-hidden sm:h-60">
                  <video autoPlay loop muted playsInline aria-label={`Banner de ${creator.name}`} className="h-full w-full object-cover">
                    <source src={creator.banner} type="video/mp4" />
                  </video>
                  <div className="absolute inset-0 bg-gradient-to-t from-[#102d20]/65 via-transparent to-transparent" />
                  <span className="absolute bottom-5 left-6 text-xs font-bold uppercase tracking-[0.2em] text-white/75">VHI Labs · 0{index + 1}</span>
                </div>
                <div className="px-7 pb-8 sm:px-9 sm:pb-10">
                  <img src={creator.photo} alt={creator.name} loading="lazy" className="-mt-16 relative h-32 w-32 rounded-2xl border-4 border-white object-cover shadow-xl" />
                  <h3 className="mt-6 text-2xl font-semibold tracking-tight text-[#1d402d]">{creator.name}</h3>
                  <p className="mt-2 text-sm font-semibold text-[#6b9272]">{creator.role}</p>
                  <p className="mt-5 max-w-xl text-sm leading-7 text-[#78877c]">{creator.bio}</p>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <a href={creator.portfolio} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#eaf1ea] px-4 py-2.5 text-xs font-semibold text-[#315d3e] transition hover:bg-[#dfeade]"><Globe size={14} /> Portfólio</a>
                    <a href={creator.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#eaf1ea] px-4 py-2.5 text-xs font-semibold text-[#315d3e] transition hover:bg-[#dfeade]"><Github size={14} /> GitHub</a>
                    <a href={creator.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#eaf1ea] px-4 py-2.5 text-xs font-semibold text-[#315d3e] transition hover:bg-[#dfeade]"><Linkedin size={14} /> LinkedIn</a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#edf3ed] px-5 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-7xl rounded-[2rem] border border-[#dfe9df] bg-white p-8 sm:p-12">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#729078]">Sobre a iniciativa</p>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-[#1d402d] sm:text-4xl">VHI Labs — tecnologia construída em parceria.</h2>
          <p className="mt-5 max-w-3xl text-sm leading-7 text-[#78877c]">O VetHub é um dos projetos desenvolvidos pela VHI Labs. A plataforma evolui a partir da colaboração entre seus criadores, com o objetivo de organizar processos e apoiar a rotina de clínicas e equipes veterinárias.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/" className="inline-flex items-center gap-2 rounded-full border border-[#dce7dc] px-5 py-3 text-sm font-semibold text-[#42634c] transition hover:bg-[#f4f8f4]"><ArrowLeft size={15} /> Voltar ao início</Link>
            <Link to="/login" className="inline-flex items-center gap-2 rounded-full bg-[#204b34] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#173c29]">Acessar VetHub <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>

      <footer className="bg-[#102d20] px-5 py-8 text-center text-xs text-white/45 sm:px-8">
        <p>© {new Date().getFullYear()} VetHub · Uma plataforma VHI Labs</p>
      </footer>
    </main>
  )
}
