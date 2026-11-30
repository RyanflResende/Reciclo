import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  Recycle, Home, ClipboardList, Target, Handshake, FileText, Settings, Bell, Factory, Users, User,
  MapPin, ArrowLeft, DollarSign, Package, Truck, Leaf, Plus, Trash2, Pencil, LogOut, Check, Route as RouteIcon, Search, Contrast, ChevronLeft, ChevronRight, Pause, Play,
} from "lucide-react";
import recife from "@/assets/recife.jpg";
import logo from "@/assets/reciclo-logo.png.asset.json";
import {
  MATERIALS, STAGES, LAST_STAGE, buildDealItems, isoDate, matchDemand, routeKm, routeStops, separateKm,
  type Demand, type Lot, type Role, type State,
} from "@/lib/reciclo";
import { useRecicloData, type Ops } from "@/lib/reciclo-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Reciclo — Conectando resíduos a um futuro melhor" },
      { name: "description", content: "Reciclo: plataforma B2B que conecta cooperativas, catadores e indústrias recicladoras em Recife." },
      { property: "og:title", content: "Reciclo — Conectando resíduos a um futuro melhor" },
      { property: "og:description", content: "Matching de materiais recicláveis, rotas otimizadas e rastreabilidade em Recife." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Screen = "inicio" | "demandas" | "demanda-form" | "matches" | "lotes" | "lote-form" | "oportunidades" | "negociacoes" | "negociacao" | "relatorios" | "config";
type Nav = { s: Screen; id?: string | undefined };
type Go = (s: Screen, id?: string) => void;
type Guard = (fn: () => Promise<unknown>) => Promise<boolean>;
type P = { st: State; go: Go; id?: string | undefined; ops: Ops; guard: Guard; busy: boolean };

const fmt = (n: number) => n.toLocaleString("pt-BR");
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const roleLabel: Record<Role, string> = { industria: "Indústria", cooperativa: "Cooperativa", catador: "Catador" };
const defaultName: Record<Role, string> = { industria: "Wise Plásticos", cooperativa: "Cooperativa A", catador: "José (catador)" };

function Index() {
  const hydrated = useHydrated();
  const { state: st, ops, isLoading, error, retry } = useRecicloData();
  const [nav, setNav] = useState<Nav>({ s: "inicio" });
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const go: Go = (s, id) => { setNav({ s, id }); window.scrollTo(0, 0); };

  const guard = useCallback<Guard>(async (fn) => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      return true;
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Não foi possível concluir a ação.");
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  if (!hydrated || isLoading) return <Splash label="Carregando os dados da plataforma..." />;
  if (error) return <Splash error label="Não foi possível conectar à base de dados." onRetry={retry} />;

  if (!st.user) {
    return <Login busy={busy} onEnter={async (role, name) => { await ops.enter(role, name); go("inicio"); }} />;
  }

  const isInd = st.user.role === "industria";
  const p: P = { st, go, id: nav.id, ops, guard, busy };
  return (
    <Shell st={st} active={nav.s} go={go} ops={ops} guard={guard} busy={busy}
      error={actionError} onDismissError={() => setActionError(null)}>
      {nav.s === "inicio" && (isInd ? <IndDashboard {...p} /> : <SupDashboard {...p} />)}
      {nav.s === "demandas" && <Demands {...p} />}
      {nav.s === "demanda-form" && <DemandForm {...p} />}
      {nav.s === "matches" && <Matches {...p} />}
      {nav.s === "lotes" && <Lots {...p} />}
      {nav.s === "lote-form" && <LotForm {...p} />}
      {nav.s === "oportunidades" && <Opportunities {...p} />}
      {nav.s === "negociacoes" && <Deals {...p} />}
      {nav.s === "negociacao" && <DealDetail {...p} />}
      {nav.s === "relatorios" && <Reports {...p} />}
      {nav.s === "config" && <Config {...p} />}
    </Shell>
  );
}

function Splash({ label, error, onRetry }: { label: string; error?: boolean; onRetry?: () => void }) {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-6">
      <div className="text-center">
        <img id="logo-carregando" src={logo.url} alt="Logo Reciclo" className="logo-carregando mx-auto h-32 w-auto object-contain" />
        <p className="mt-4 text-muted-foreground">{label}</p>
        {error && onRetry && <Btn className="mt-6" onClick={onRetry}>Tentar de novo</Btn>}
      </div>
    </div>
  );
}

function Login({ onEnter, busy }: { onEnter: (r: Role, name: string) => Promise<void>; busy: boolean }) {
  const [role, setRole] = useState<Role | null>(null);
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const roles: { r: Role; icon: typeof Factory; d: string }[] = [
    { r: "industria", icon: Factory, d: "Compre materiais recicláveis" },
    { r: "cooperativa", icon: Users, d: "Comercialize seus materiais" },
    { r: "catador", icon: User, d: "Cadastre seus materiais" },
  ];
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role) return;
    setErr("");
    try {
      await onEnter(role, name.trim());
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Não foi possível entrar. Tente de novo.");
    }
  };
  return (
    <div id="tela-entrada" className="tela-entrada min-h-screen grid md:grid-cols-2 bg-card">
      <div className="flex flex-col items-center justify-center px-8 py-12">
        <img id="logo-entrada" src={logo.url} alt="Logo Reciclo" className="logo-entrada h-44 w-auto object-contain" />
        <p className="mt-1 text-center text-lg text-primary/80">Conectando resíduos<br />a um futuro melhor</p>
        <div id="lista-perfis" className="lista-perfis mt-8 w-full max-w-md space-y-3">
          {roles.map((x) => (
            <button key={x.r} id={`btn-perfil-${x.r}`} onClick={() => { setRole(x.r); setName(defaultName[x.r]); setErr(""); }}
              className={`btn-perfil ${role === x.r ? "btn-perfil-ativo" : ""} group flex w-full items-center gap-4 rounded-xl border p-4 text-left transition hover:border-brand hover:bg-accent ${role === x.r ? "border-brand bg-accent" : "border-border bg-card"}`}>
              <span className="grid h-14 w-14 place-items-center rounded-full bg-muted text-primary"><x.icon className="h-7 w-7" /></span>
              <span className="flex-1"><span className="block font-semibold">{roleLabel[x.r]}</span><span className="text-sm text-muted-foreground">{x.d}</span></span>
              {role === x.r && <Check className="h-5 w-5 text-brand" />}
            </button>
          ))}
          {role && (
            <form id="form-entrada" className="form-entrada space-y-3 pt-3" onSubmit={submit}>
              <label className="block text-sm font-medium">Nome da {role === "catador" ? "pessoa" : "organização"}</label>
              <input id="campo-nome-entrada" autoFocus className={`campo-nome-entrada ${inputCls}`} value={name} onChange={(e) => setName(e.target.value)} />
              <button id="btn-entrar" disabled={busy || !name.trim()} className="btn-entrar w-full rounded-lg bg-primary py-3.5 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
                {busy ? "Entrando..." : `Entrar como ${roleLabel[role]}`}
              </button>
              {err && <p className="text-sm text-destructive">{err}</p>}
            </form>
          )}
        </div>
      </div>
      <figure id="foto-recife" className="foto-recife relative hidden md:block">
        <img src={recife} alt="Vista aérea de Recife" width={768} height={1152} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-sidebar via-sidebar/30 to-transparent" />
        <p className="absolute bottom-12 right-10 text-right text-3xl font-semibold leading-tight text-primary-foreground">
          Juntos <Leaf className="inline h-7 w-7 text-brand" /><br />por uma Recife<br /><span className="text-2xl font-normal">mais sustentável</span>
        </p>
      </figure>
    </div>
  );
}

function Shell({ st, active, go, ops, guard, busy, error, onDismissError, children }: {
  st: State; active: Screen; go: Go; ops: Ops; guard: Guard; busy: boolean; error: string | null; onDismissError: () => void; children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const u = st.user!;
  const isInd = u.role === "industria";
  const nav: { k: Screen; t: string; i: typeof Home; also?: Screen[] }[] = [
    { k: "inicio", t: "Início", i: Home },
    ...(isInd
      ? [{ k: "demandas" as Screen, t: "Demandas", i: ClipboardList, also: ["demanda-form" as Screen] }, { k: "matches" as Screen, t: "Matches", i: Target }]
      : [{ k: "lotes" as Screen, t: "Meus lotes", i: Package, also: ["lote-form" as Screen] }, { k: "oportunidades" as Screen, t: "Oportunidades", i: Search }]),
    { k: "negociacoes", t: "Negociações", i: Handshake, also: ["negociacao"] },
    { k: "relatorios", t: "Relatórios", i: FileText },
    { k: "config", t: "Configurações", i: Settings },
  ];
  const unread = st.notices.filter((n) => !n.read).length;
  const [hc, setHc] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    document.documentElement.classList.toggle("hc", hc);
  }, [hc]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div id="layout-app" className="layout-app flex min-h-screen bg-background">
      <aside id="menu-lateral" className={`menu-lateral ${menu ? "menu-lateral-aberto" : ""} fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-sidebar p-5 text-sidebar-foreground transition-transform md:sticky md:top-0 md:h-screen md:translate-x-0 ${menu ? "translate-x-0" : "-translate-x-full"}`}>
        <button id="logo-menu" onClick={() => go("inicio")} className="logo-menu flex items-center gap-2 text-xl font-bold text-primary-foreground"><Recycle className="h-7 w-7 text-brand" /> RECICLO</button>
        <nav id="menu-navegacao" className="menu-navegacao mt-8" aria-label="Menu principal">
          <ul id="lista-menu" className="lista-menu space-y-1">
          {nav.map((n) => {
            const on = active === n.k || n.also?.includes(active);
            return (
              <li key={n.k} className="menu-item">
              <button id={`btn-menu-${n.k}`} onClick={() => { go(n.k); setMenu(false); }} aria-current={on ? "page" : undefined}
                className={`menu-botao flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${on ? "menu-botao-ativo nav-active bg-sidebar-accent text-primary-foreground" : "hover:bg-sidebar-accent/60"}`}>
                <n.i className="h-5 w-5" /> {n.t}
              </button>
              </li>
            );
          })}
          </ul>
        </nav>
        <div id="perfil-menu" className="perfil-menu mt-auto flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-card font-bold text-primary">{u.name[0]}</span>
          <div className="flex-1 min-w-0"><p className="truncate text-sm font-semibold text-primary-foreground">{u.name}</p><p className="text-xs">{roleLabel[u.role]}</p></div>
          <button id="btn-sair" onClick={() => ops.logout()} aria-label="Sair" className="btn-sair rounded p-1.5 hover:bg-sidebar-accent"><LogOut className="h-4 w-4" /></button>
        </div>
      </aside>
      {menu && <div id="fundo-menu-mobile" className="fundo-menu-mobile fixed inset-0 z-30 bg-foreground/40 md:hidden" onClick={() => setMenu(false)} />}
      <main id="conteudo-principal" className="conteudo-principal relative min-w-0 flex-1 px-5 py-6 md:px-10 md:py-8">
        <header id="cabecalho" className={`cabecalho ${scrolled ? "cabecalho-rolado" : ""} sticky top-0 z-20 -mx-5 mb-6 flex items-center justify-between px-5 py-2 transition md:-mx-10 md:px-10 ${scrolled ? "is-scrolled bg-card/95 shadow-md backdrop-blur" : ""}`}>
          <button id="btn-menu-mobile" className="btn-menu-mobile rounded-lg border border-border bg-card px-3 py-2 text-sm font-semibold md:hidden" onClick={() => setMenu(true)} aria-expanded={menu}>Menu</button>
          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            <button id="btn-alto-contraste" onClick={() => setHc(!hc)} aria-pressed={hc} className="btn-alto-contraste flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-sm font-semibold hover:bg-muted">
              <Contrast className="h-4 w-4" /><span className="hidden sm:inline">Alto contraste</span><span className="sr-only sm:hidden">Alto contraste</span>
            </button>
            <div className="relative">
              <button id="btn-notificacoes" aria-label="Notificações" onClick={() => { setOpen(!open); if (!open) void guard(() => ops.markNoticesRead()); }} className="btn-notificacoes relative rounded-full p-2 hover:bg-muted">
                <Bell className="h-5 w-5" />{unread > 0 && <span id="contador-notificacoes" className="contador-notificacoes absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">{unread}</span>}
              </button>
              {open && (
                <div id="painel-notificacoes" className="painel-notificacoes absolute right-0 z-20 mt-2 w-80 rounded-xl border border-border bg-card p-2 shadow-lg">
                  <p className="px-3 py-2 text-sm font-semibold">Notificações</p>
                  {st.notices.length === 0 && <p className="px-3 py-4 text-sm text-muted-foreground">Nada por aqui.</p>}
                  <div className="max-h-80 overflow-auto">{st.notices.map((n) => <p key={n.id} className={`notificacao-item ${n.read ? "" : "notificacao-nao-lida"} rounded-lg px-3 py-2 text-sm hover:bg-muted`}>{n.text}</p>)}</div>
                  {st.notices.length > 0 && <button id="btn-limpar-notificacoes" onClick={() => void guard(() => ops.clearNotices())} className="btn-limpar-notificacoes w-full px-3 py-2 text-left text-sm font-semibold text-primary">Limpar</button>}
                </div>
              )}
            </div>
            <button id="btn-avatar-perfil" onClick={() => go("config")} aria-label="Configurações do perfil" className="btn-avatar-perfil grid h-10 w-10 place-items-center rounded-full bg-primary font-bold text-primary-foreground">{u.name[0]}</button>
          </div>
        </header>
        {error && (
          <div id="aviso-erro" role="alert" className="aviso-erro mb-4 flex items-start justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <span>{error}</span>
            <button onClick={onDismissError} aria-label="Fechar aviso" className="font-bold">×</button>
          </div>
        )}
        <div id={`tela-${active}`} className={`tela-conteudo tela-${active} mx-auto max-w-4xl`}>{children}</div>
      </main>
    </div>
  );
}

const inputCls = "w-full rounded-lg border border-input bg-muted px-4 py-3 outline-none focus:border-brand";
const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => <div className={`card rounded-xl border border-border bg-card p-5 ${className}`}>{children}</div>;
const Badge = ({ children, tone = "ok" }: { children: ReactNode; tone?: "ok" | "warn" | "muted" }) => (
  <span className={`badge-status badge-status-${tone} inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${tone === "muted" ? "bg-muted text-muted-foreground" : "bg-accent text-accent-foreground"}`}>
    <span className={`h-2 w-2 rounded-full ${tone === "warn" ? "bg-tint-orange" : tone === "muted" ? "bg-muted-foreground" : "bg-brand"}`} />{children}
  </span>
);
const Btn = ({ children, onClick, variant = "primary", disabled, className = "" }: { children: ReactNode; onClick?: () => void; variant?: "primary" | "ghost"; disabled?: boolean; className?: string }) => (
  <button disabled={disabled} onClick={onClick} className={`btn btn-${variant === "primary" ? "primario" : "secundario"} inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 font-semibold transition disabled:opacity-50 ${variant === "primary" ? "bg-primary text-primary-foreground hover:bg-primary/90" : "border border-border bg-card text-primary hover:bg-muted"} ${className}`}>{children}</button>
);
const Title = ({ t, s, action }: { t: ReactNode; s: string; action?: ReactNode }) => (
  <div className="titulo-tela mb-6 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-bold">{t}</h1><p className="mt-1 text-muted-foreground">{s}</p></div>{action}</div>
);
const Back = ({ onClick }: { onClick: () => void }) => <button onClick={onClick} className="btn-voltar mb-2 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Voltar</button>;
const Empty = ({ t, action }: { t: string; action?: ReactNode }) => <Card className="estado-vazio py-10 text-center text-muted-foreground"><p>{t}</p>{action && <div className="mt-4">{action}</div>}</Card>;
const Stat = ({ t, v, i: I, onClick }: { t: string; v: string; i: typeof Home; onClick: () => void }) => (
  <button onClick={onClick} className="card-metrica flex items-start justify-between rounded-xl border border-border bg-card p-5 text-left transition hover:border-brand">
    <div><p className="text-sm text-muted-foreground">{t}</p><p className="mt-2 text-3xl font-bold">{v}</p></div>
    <span className="grid h-12 w-12 place-items-center rounded-lg bg-accent text-brand"><I className="h-6 w-6" /></span>
  </button>
);
const Field = ({ t, children }: { t: string; children: ReactNode }) => <label className="campo-formulario block"><span className="mb-2 mt-5 block font-medium">{t} <span className="text-destructive">*</span></span>{children}</label>;
const statusDemand = (d: Demand) => d.status === "ativa" ? <Badge>Ativa</Badge> : d.status === "negociando" ? <Badge tone="warn">Em negociação</Badge> : <Badge tone="muted">Concluída</Badge>;
const statusLot = (l: Lot) => l.status === "disponivel" ? <Badge>Disponível</Badge> : l.status === "reservado" ? <Badge tone="warn">Reservado</Badge> : <Badge tone="muted">Vendido</Badge>;
const MatIcon = () => <span className="icone-material grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><Recycle className="h-5 w-5" /></span>;

/* ---------- Indústria ---------- */
function IndDashboard({ st, go }: P) {
  const me = st.user!;
  const mine = st.demands.filter((d) => d.ownerId === me.id);
  const deals = st.deals.filter((d) => d.industryId === me.id);
  const active = mine.filter((d) => d.status === "ativa");
  const matchCount = active.reduce((a, d) => a + matchDemand(d, st.lots).picked.length, 0);
  const inNeg = deals.filter((d) => d.stage < LAST_STAGE).reduce((a, d) => a + d.lots.reduce((x, l) => x + l.kg, 0), 0);
  const saved = deals.reduce((a, d) => a + (separateKm(d.lots) - routeKm(d.lots)) * 4.5, 0);
  return (
    <>
      <Title t={<><span className="text-primary">Olá,</span> {me.name}</>} s="Aqui está um resumo da sua operação." action={<Btn onClick={() => go("demanda-form")}><Plus className="h-4 w-4" />Nova demanda</Btn>} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Stat t="Demandas ativas" v={String(active.length)} i={ClipboardList} onClick={() => go("demandas")} />
        <Stat t="Lotes compatíveis" v={String(matchCount)} i={Target} onClick={() => go("matches")} />
        <Stat t="Material em negociação" v={`${fmt(inNeg)} kg`} i={Package} onClick={() => go("negociacoes")} />
        <Stat t="Economia de frete estimada" v={brl(saved)} i={DollarSign} onClick={() => go("relatorios")} />
      </div>
      <MaterialCarousel st={st} />
      <div className="mt-8 mb-3 flex justify-between"><h2 className="text-lg font-semibold">Demandas recentes</h2><button onClick={() => go("demandas")} className="text-sm font-semibold text-primary">Ver todas</button></div>
      {mine.length === 0 ? <Empty t="Nenhuma demanda ainda." /> : (
        <div className="space-y-3">{mine.slice(0, 3).map((d) => (
          <button key={d.id} onClick={() => go("matches", d.id)} className="w-full text-left">
            <Card className="flex items-center gap-4 transition hover:border-brand"><MatIcon />
              <div className="flex-1"><p className="font-semibold">{d.material}</p><p className="text-sm text-muted-foreground">{fmt(d.kg)} kg • Qualidade mín. {d.minQuality}%</p></div>
              <div className="text-right">{statusDemand(d)}<p className="mt-1 text-sm text-muted-foreground">{d.createdAt}</p></div>
            </Card>
          </button>))}</div>
      )}
      <h2 className="mt-8 mb-3 text-lg font-semibold">Materiais disponíveis no mercado</h2>
      <Card className="divide-y divide-border p-0">
        {st.lots.filter((l) => l.status === "disponivel").slice(0, 6).map((l) => (
          <div key={l.id} className="grid grid-cols-3 items-center gap-2 px-5 py-4 sm:grid-cols-4">
            <span className="font-semibold">{l.material}</span><span className="text-muted-foreground">{fmt(l.kg)} kg</span>
            <span className="text-muted-foreground">{l.quality}%</span><span className="hidden text-sm text-muted-foreground sm:block">{l.owner}</span>
          </div>
        ))}
      </Card>
    </>
  );
}

function Demands({ st, go, ops, guard, busy }: P) {
  const mine = st.demands.filter((d) => d.ownerId === st.user!.id);
  return (
    <>
      <Title t="Minhas demandas" s="Materiais que você deseja comprar." action={<Btn onClick={() => go("demanda-form")}><Plus className="h-4 w-4" />Nova demanda</Btn>} />
      {mine.length === 0 ? <Empty t="Você ainda não cadastrou demandas." /> : (
        <div className="space-y-3">{mine.map((d) => {
          const m = matchDemand(d, st.lots);
          return (
            <Card key={d.id} className="flex flex-wrap items-center gap-4"><MatIcon />
              <div className="flex-1"><p className="font-semibold">{d.material} · {fmt(d.kg)} kg</p><p className="text-sm text-muted-foreground">Qualidade mín. {d.minQuality}% • {d.location} • {d.createdAt}</p>
                {d.status === "ativa" && <p className="mt-1 text-sm text-primary">{m.picked.length} lote(s) compatível(is) · {m.coverage}% coberto</p>}</div>
              {statusDemand(d)}
              <div className="flex gap-2">
                {d.status === "ativa" && <Btn onClick={() => go("matches", d.id)}>Ver matches</Btn>}
                {d.status !== "ativa" && <Btn variant="ghost" onClick={() => go("negociacoes")}>Negociação</Btn>}
                {d.status === "ativa" && <button aria-label="Excluir" disabled={busy} onClick={() => confirm("Excluir esta demanda?") && void guard(() => ops.deleteDemand(d.id))} className="rounded-lg border border-border p-3 hover:bg-muted disabled:opacity-50"><Trash2 className="h-4 w-4" /></button>}
              </div>
            </Card>);
        })}</div>
      )}
    </>
  );
}

function DemandForm({ go, ops }: P) {
  const [d, setD] = useState({ material: "PET", kg: "2000", q: "80", loc: "Recife - PE" });
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const save = async () => {
    const kg = Number(d.kg), q = Number(d.q);
    if (!(kg > 0)) return setErr("Informe uma quantidade maior que zero.");
    if (!(q >= 0 && q <= 100)) return setErr("A qualidade deve estar entre 0 e 100%.");
    if (!d.loc.trim()) return setErr("Informe a localização.");
    setErr("");
    setSaving(true);
    try {
      const id = await ops.createDemand({ material: d.material, kg, minQuality: q, location: d.loc });
      go("matches", id ?? undefined);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Não foi possível cadastrar a demanda.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="max-w-xl">
      <Back onClick={() => go("demandas")} />
      <Title t="Cadastrar demanda" s="Informe os materiais que você deseja comprar." />
      <Field t="Material"><select value={d.material} onChange={(e) => setD({ ...d, material: e.target.value })} className={inputCls}>{MATERIALS.map((m) => <option key={m}>{m}</option>)}</select></Field>
      <Field t="Quantidade (kg)"><input className={inputCls} type="number" min={1} value={d.kg} onChange={(e) => setD({ ...d, kg: e.target.value })} /></Field>
      <Field t="Qualidade mínima (%)"><input className={inputCls} type="number" min={0} max={100} value={d.q} onChange={(e) => setD({ ...d, q: e.target.value })} /></Field>
      <Field t="Localização"><div className="relative"><input className={inputCls} value={d.loc} onChange={(e) => setD({ ...d, loc: e.target.value })} /><MapPin className="absolute right-4 top-3.5 h-5 w-5" /></div></Field>
      {err && <p className="mt-4 text-sm text-destructive">{err}</p>}
      <Btn className="mt-8 w-full" disabled={saving} onClick={save}>{saving ? "Cadastrando..." : "Cadastrar demanda"}</Btn>
      <button onClick={() => go("demandas")} className="mt-4 w-full font-semibold text-primary">Cancelar</button>
    </div>
  );
}

function Matches({ st, go, id, ops, guard, busy }: P) {
  const mine = st.demands.filter((d) => d.ownerId === st.user!.id && d.status === "ativa");
  const [sel, setSel] = useState(id ?? mine[0]?.id);
  const demand = mine.find((d) => d.id === sel) ?? mine[0];
  if (!demand) return (<><Title t="Matches" s="Cruzamos sua demanda com os lotes disponíveis." /><Empty t="Nenhuma demanda ativa para buscar matches." action={<Btn onClick={() => go("demanda-form")}>Cadastrar demanda</Btn>} /></>);
  const m = matchDemand(demand, st.lots);
  const stops = routeStops(m.picked.map((p) => ({ owner: p.lot.owner, km: p.lot.km, kg: p.kg })));
  const start = async () => {
    const ok = await guard(() => ops.startDeal(demand.id, buildDealItems(demand, st.lots)));
    if (ok) go("negociacoes");
  };
  return (
    <>
      <Title t="Matches encontrados" s="Tipo + quantidade + qualidade + localização: as melhores fontes para você." />
      {mine.length > 1 && <select value={demand.id} onChange={(e) => setSel(e.target.value)} className={`${inputCls} mb-4`}>{mine.map((d) => <option key={d.id} value={d.id}>{d.material} · {fmt(d.kg)} kg · mín. {d.minQuality}%</option>)}</select>}
      <Card className="flex items-center gap-4"><MatIcon />
        <div className="flex-1"><p className="font-semibold">Demanda: {demand.material}</p><p className="text-sm text-muted-foreground">{fmt(demand.kg)} kg • Qualidade mín. {demand.minQuality}%</p></div>{statusDemand(demand)}
      </Card>
      {m.picked.length === 0 ? <div className="mt-4"><Empty t="Ainda não há lotes compatíveis. Avisaremos quando cooperativas cadastrarem esse material." /></div> : (
        <>
          <div className="mt-4 grid gap-4 md:grid-cols-[1fr_220px]">
            <Card><h2 className="text-lg font-semibold">Fornecedores selecionados</h2>
              <div className="divide-y divide-border">{m.picked.map((p) => (
                <div key={p.lot.id} className="flex items-center gap-4 py-4">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-brand text-primary-foreground"><Recycle className="h-5 w-5" /></span>
                  <div className="flex-1"><p className="font-semibold">{p.lot.owner}</p><p className="text-sm text-muted-foreground">{fmt(p.kg)} kg{p.kg < p.lot.kg ? ` de ${fmt(p.lot.kg)}` : ""} • {p.lot.quality}% • {p.lot.km} km • {brl(p.lot.price)}/kg</p></div>
                  <Badge>{p.score}%</Badge>
                </div>))}</div>
            </Card>
            <Card className="flex flex-col items-center justify-center text-center">
              <div className="grid h-32 w-32 place-items-center rounded-full" style={{ background: `conic-gradient(var(--primary) ${m.compat}%, var(--border) 0)` }}>
                <div className="grid h-[108px] w-[108px] place-items-center rounded-full bg-card text-3xl font-bold">{m.compat}%</div>
              </div>
              <p className="mt-3 text-primary">Compatibilidade total</p>
            </Card>
          </div>
          <Card className="mt-4">
            <div className="mb-5 grid gap-4 sm:grid-cols-4">
              <div><p className="text-sm text-muted-foreground">Total encontrado</p><p className="text-lg font-semibold">{fmt(m.total)} kg ({m.coverage}%)</p></div>
              <div><p className="text-sm text-muted-foreground">Valor estimado</p><p className="text-lg font-semibold">{brl(m.value)}</p></div>
              <div><p className="text-sm text-muted-foreground">Rota consolidada</p><p className="text-lg font-semibold">{routeKm(stops)} km</p></div>
              <div><p className="text-sm text-muted-foreground">Sem consolidar</p><p className="text-lg font-semibold">{separateKm(stops)} km</p></div>
            </div>
            <Btn className="w-full" disabled={busy} onClick={start}><Handshake className="h-4 w-4" />{busy ? "Abrindo negociação..." : "Iniciar negociação e agendar coleta"}</Btn>
          </Card>
        </>
      )}
    </>
  );
}

/* ---------- Cooperativa / Catador ---------- */
function SupDashboard({ st, go }: P) {
  const me = st.user!;
  const lots = st.lots.filter((l) => l.ownerId === me.id);
  const deals = st.deals.filter((d) => d.lots.some((l) => l.ownerId === me.id));
  const earned = deals.reduce((a, d) => a + d.lots.filter((l) => l.ownerId === me.id).reduce((x, l) => x + l.kg * l.price, 0), 0);
  const opps = st.demands.filter((d) => d.status === "ativa" && lots.some((l) => l.status === "disponivel" && l.material === d.material && l.quality >= d.minQuality));
  return (
    <>
      <Title t={<><span className="text-primary">Olá,</span> {me.name}</>} s="Acompanhe seus lotes e negociações." action={<Btn onClick={() => go("lote-form")}><Plus className="h-4 w-4" />Cadastrar material</Btn>} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Stat t="Lotes disponíveis" v={String(lots.filter((l) => l.status === "disponivel").length)} i={Package} onClick={() => go("lotes")} />
        <Stat t="Oportunidades compatíveis" v={String(opps.length)} i={Search} onClick={() => go("oportunidades")} />
        <Stat t="Negociações" v={String(deals.length)} i={Handshake} onClick={() => go("negociacoes")} />
        <Stat t="Receita negociada" v={brl(earned)} i={DollarSign} onClick={() => go("relatorios")} />
      </div>
      <MaterialCarousel st={st} />
      <div className="mt-8 mb-3 flex justify-between"><h2 className="text-lg font-semibold">Indústrias procurando seu material</h2><button onClick={() => go("oportunidades")} className="text-sm font-semibold text-primary">Ver todas</button></div>
      {opps.length === 0 ? <Empty t="Nenhuma demanda compatível com seus lotes agora." /> : <div className="space-y-3">{opps.slice(0, 3).map((d) => <OppCard key={d.id} d={d} />)}</div>}
    </>
  );
}
const OppCard = ({ d }: { d: Demand }) => (
  <Card className="flex items-center gap-4"><span className="grid h-11 w-11 place-items-center rounded-full bg-muted text-brand"><Factory className="h-5 w-5" /></span>
    <div className="flex-1"><p className="font-semibold">{d.owner} precisa de {d.material}</p><p className="text-sm text-muted-foreground">{fmt(d.kg)} kg • Qualidade mín. {d.minQuality}% • {d.location}</p></div>{statusDemand(d)}
  </Card>
);

function Lots({ st, go, ops, guard, busy }: P) {
  const lots = st.lots.filter((l) => l.ownerId === st.user!.id);
  return (
    <>
      <Title t="Meus lotes" s="Materiais que você tem disponíveis para venda." action={<Btn onClick={() => go("lote-form")}><Plus className="h-4 w-4" />Cadastrar material</Btn>} />
      {lots.length === 0 ? <Empty t="Nenhum lote cadastrado." /> : (
        <div className="space-y-3">{lots.map((l) => (
          <Card key={l.id} className="flex flex-wrap items-center gap-4"><MatIcon />
            <div className="flex-1"><p className="font-semibold">{l.material} · {fmt(l.kg)} kg</p>
              <p className="text-sm text-muted-foreground">Qualidade {l.quality}% • {l.location} ({l.km} km) • {brl(l.price)}/kg • Disponível {l.date} • {l.transport ? "Precisa de transporte" : "Entrega própria"}</p></div>
            {statusLot(l)}
            {l.status === "disponivel" && <div className="flex gap-2">
              <button aria-label="Editar" onClick={() => go("lote-form", l.id)} className="rounded-lg border border-border p-3 hover:bg-muted"><Pencil className="h-4 w-4" /></button>
              <button aria-label="Excluir" disabled={busy} onClick={() => confirm("Excluir este lote?") && void guard(() => ops.deleteLot(l.id))} className="rounded-lg border border-border p-3 hover:bg-muted disabled:opacity-50"><Trash2 className="h-4 w-4" /></button>
            </div>}
          </Card>))}</div>
      )}
    </>
  );
}

function LotForm({ st, go, id, ops }: P) {
  const ex = st.lots.find((l) => l.id === id);
  const [d, setD] = useState({ material: ex?.material ?? "PET", kg: String(ex?.kg ?? 500), quality: String(ex?.quality ?? 85), location: ex?.location ?? "Campo Grande", km: String(ex?.km ?? 8), date: ex?.date ?? new Date().toLocaleDateString("pt-BR"), price: String(ex?.price ?? 2), transport: ex?.transport ?? true });
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const save = async () => {
    const kg = Number(d.kg), quality = Number(d.quality), km = Number(d.km), price = Number(d.price);
    if (!(kg > 0)) return setErr("Informe uma quantidade maior que zero.");
    if (!(quality >= 0 && quality <= 100)) return setErr("A qualidade deve estar entre 0 e 100%.");
    if (!(km >= 0) || !(price >= 0) || !d.location.trim()) return setErr("Preencha localização, distância e valor.");
    const availableOn = isoDate(d.date);
    if (!availableOn) return setErr("Data inválida. Use o formato DD/MM/AAAA.");
    setErr("");
    setSaving(true);
    try {
      const input = { material: d.material, kg, quality, km, location: d.location, availableOn, price, transport: d.transport };
      if (ex) await ops.updateLot(ex.id, input);
      else await ops.createLot(input);
      go("lotes");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Não foi possível salvar o lote.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="max-w-xl">
      <Back onClick={() => go("lotes")} />
      <Title t={ex ? "Editar lote" : "Cadastrar material"} s="Informe o que você tem disponível. A Reciclo cruza com a demanda das indústrias." />
      <Field t="Tipo de material"><select value={d.material} onChange={(e) => setD({ ...d, material: e.target.value })} className={inputCls}>{MATERIALS.map((m) => <option key={m}>{m}</option>)}</select></Field>
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Field t="Quantidade (kg)"><input className={inputCls} type="number" value={d.kg} onChange={(e) => setD({ ...d, kg: e.target.value })} /></Field>
        <Field t="Qualidade / pureza (%)"><input className={inputCls} type="number" value={d.quality} onChange={(e) => setD({ ...d, quality: e.target.value })} /></Field>
        <Field t="Bairro / localização"><input className={inputCls} value={d.location} onChange={(e) => setD({ ...d, location: e.target.value })} /></Field>
        <Field t="Distância até a indústria (km)"><input className={inputCls} type="number" value={d.km} onChange={(e) => setD({ ...d, km: e.target.value })} /></Field>
        <Field t="Data de disponibilidade"><input className={inputCls} value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} /></Field>
        <Field t="Valor desejado (R$/kg)"><input className={inputCls} type="number" step="0.1" value={d.price} onChange={(e) => setD({ ...d, price: e.target.value })} /></Field>
      </div>
      <label className="mt-6 flex items-center gap-3 font-medium"><input type="checkbox" className="h-5 w-5 accent-[var(--primary)]" checked={d.transport} onChange={(e) => setD({ ...d, transport: e.target.checked })} />Preciso de transporte</label>
      {err && <p className="mt-4 text-sm text-destructive">{err}</p>}
      <Btn className="mt-8 w-full" disabled={saving} onClick={save}>{saving ? "Salvando..." : ex ? "Salvar alterações" : "Cadastrar lote"}</Btn>
      <button onClick={() => go("lotes")} className="mt-4 w-full font-semibold text-primary">Cancelar</button>
    </div>
  );
}

function Opportunities({ st }: P) {
  const me = st.user!;
  const myLots = st.lots.filter((l) => l.ownerId === me.id && l.status === "disponivel");
  const open = st.demands.filter((d) => d.status === "ativa");
  return (
    <>
      <Title t="Oportunidades" s="Demandas abertas das indústrias. Quando a indústria inicia a negociação, seus lotes compatíveis são reservados." />
      {open.length === 0 ? <Empty t="Nenhuma demanda aberta no momento." /> : <div className="space-y-3">{open.map((d) => {
        const fit = myLots.filter((l) => l.material === d.material && l.quality >= d.minQuality);
        const inMatch = matchDemand(d, st.lots).picked.some((p) => p.lot.ownerId === me.id);
        return (
          <Card key={d.id}>
            <div className="flex items-center gap-4"><span className="grid h-11 w-11 place-items-center rounded-full bg-muted text-brand"><Factory className="h-5 w-5" /></span>
              <div className="flex-1"><p className="font-semibold">{d.owner} · {d.material}</p><p className="text-sm text-muted-foreground">{fmt(d.kg)} kg • Qualidade mín. {d.minQuality}% • {d.location}</p></div>
              {fit.length ? (inMatch ? <Badge>Você está no match</Badge> : <Badge tone="warn">Compatível, fora do top</Badge>) : <Badge tone="muted">Sem lote compatível</Badge>}
            </div>
            {fit.length > 0 && <p className="mt-3 text-sm text-muted-foreground">Seus lotes compatíveis: {fit.map((l) => `${fmt(l.kg)} kg (${l.quality}%)`).join(", ")}</p>}
          </Card>);
      })}</div>}
    </>
  );
}

/* ---------- Comum ---------- */
const myDeals = (st: State) => st.user!.role === "industria"
  ? st.deals.filter((d) => d.industryId === st.user!.id)
  : st.deals.filter((d) => d.lots.some((l) => l.ownerId === st.user!.id));

function Deals({ st, go }: P) {
  const deals = myDeals(st);
  return (
    <>
      <Title t="Negociações" s="Acompanhe coleta, rota e rastreabilidade de cada lote." />
      {deals.length === 0 ? <Empty t="Nenhuma negociação ainda." action={st.user!.role === "industria" ? <Btn onClick={() => go("matches")}>Ver matches</Btn> : undefined} /> : (
        <div className="space-y-3">{deals.map((d) => {
          const kg = d.lots.reduce((a, l) => a + l.kg, 0);
          return (
            <button key={d.id} onClick={() => go("negociacao", d.id)} className="w-full text-left">
              <Card className="transition hover:border-brand">
                <div className="flex items-center gap-4"><MatIcon />
                  <div className="flex-1"><p className="font-semibold">{d.material} · {fmt(kg)} kg → {d.industry}</p><p className="text-sm text-muted-foreground">{d.lots.map((l) => l.owner).join(" + ")} • {d.createdAt}</p></div>
                  {d.stage === LAST_STAGE ? <Badge tone="muted">Concluída</Badge> : <Badge tone="warn">{STAGES[d.stage]}</Badge>}
                </div>
                <div className="mt-4 flex gap-1">{STAGES.map((s, i) => <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= d.stage ? "bg-brand" : "bg-border"}`} />)}</div>
              </Card>
            </button>);
        })}</div>
      )}
    </>
  );
}

function DealDetail({ st, go, id, ops, guard, busy }: P) {
  const d = st.deals.find((x) => x.id === id);
  if (!d) return <Empty t="Negociação não encontrada." action={<Btn onClick={() => go("negociacoes")}>Voltar</Btn>} />;
  const stops = routeStops(d.lots);
  const kg = d.lots.reduce((a, l) => a + l.kg, 0);
  const value = d.lots.reduce((a, l) => a + l.kg * l.price, 0);
  const done = d.stage === LAST_STAGE;
  return (
    <>
      <Back onClick={() => go("negociacoes")} />
      <Title t={`${d.material} · ${fmt(kg)} kg`} s={`Coleta consolidada para ${d.industry} · iniciada em ${d.createdAt}`} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-sm text-muted-foreground">Valor total</p><p className="text-xl font-semibold">{brl(value)}</p></Card>
        <Card><p className="text-sm text-muted-foreground">Rota otimizada</p><p className="text-xl font-semibold">{routeKm(stops)} km</p></Card>
        <Card><p className="text-sm text-muted-foreground">Km evitados</p><p className="text-xl font-semibold text-primary">{separateKm(stops) - routeKm(stops)} km</p></Card>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="mb-5 flex items-center gap-2 text-lg font-semibold"><RouteIcon className="h-5 w-5 text-brand" />Rota logística</h2>
          <ol className="relative ml-4 border-l-2 border-dashed border-brand">
            {[...stops.map((s) => ({ t: `${s.owner} — ${s.km} km`, sub: `Coletar ${fmt(s.kg)} kg`, end: false })), { t: `${d.industry} — entrega`, sub: `Descarregar ${fmt(kg)} kg`, end: true }].map((s, i) => (
              <li key={i} className="mb-7 ml-6 last:mb-0">
                <span className="absolute -left-[17px] grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground">{s.end ? <Factory className="h-4 w-4" /> : <Truck className="h-4 w-4" />}</span>
                <p className="pt-1 font-semibold">{s.t}</p><p className="text-sm text-muted-foreground">Parada {i + 1} · {s.sub}</p>
              </li>))}
          </ol>
        </Card>
        <Card>
          <h2 className="mb-5 text-lg font-semibold">Rastreabilidade</h2>
          <ol className="space-y-4">{STAGES.map((s, i) => (
            <li key={s} className="flex items-center gap-3">
              <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-bold ${i <= d.stage ? "bg-brand text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{i <= d.stage ? <Check className="h-4 w-4" /> : i + 1}</span>
              <span className={i <= d.stage ? "font-semibold" : "text-muted-foreground"}>{s}</span>
              {i === d.stage && !done && <span className="ml-auto text-xs text-primary">Etapa atual</span>}
            </li>))}</ol>
          <Btn className="mt-6 w-full" disabled={done || busy} onClick={() => void guard(() => ops.advanceDeal(d.id))}>{done ? "Lote reciclado ✓" : `Confirmar: ${STAGES[d.stage + 1]}`}</Btn>
        </Card>
      </div>
      <Card className="mt-4"><h2 className="mb-3 text-lg font-semibold">Fornecedores</h2>
        <div className="divide-y divide-border">{d.lots.map((l) => <div key={l.lotId} className="flex justify-between py-3 text-sm"><span className="font-medium">{l.owner}</span><span className="text-muted-foreground">{fmt(l.kg)} kg · {brl(l.price)}/kg · {brl(l.kg * l.price)}</span></div>)}</div>
      </Card>
    </>
  );
}

function Reports({ st }: P) {
  const deals = myDeals(st);
  const me = st.user!;
  const isInd = me.role === "industria";
  const lotsOf = (d: (typeof deals)[number]) => (isInd ? d.lots : d.lots.filter((l) => l.ownerId === me.id));
  const sent = deals.reduce((a, d) => a + lotsOf(d).reduce((x, l) => x + l.kg, 0), 0);
  const recycled = deals.filter((d) => d.stage === LAST_STAGE).reduce((a, d) => a + lotsOf(d).reduce((x, l) => x + l.kg, 0), 0);
  const kmSaved = deals.reduce((a, d) => a + separateKm(d.lots) - routeKm(d.lots), 0);
  const coops = new Set(deals.flatMap((d) => d.lots.map((l) => l.owner))).size;
  const byMat = deals.reduce<Record<string, number>>((a, d) => ({ ...a, [d.material]: (a[d.material] ?? 0) + lotsOf(d).reduce((x, l) => x + l.kg, 0) }), {});
  const max = Math.max(1, ...Object.values(byMat));
  const rows: [string, string][] = [
    ["Material encaminhado", `${fmt(sent)} kg`], ["Efetivamente reciclado", `${fmt(recycled)} kg`],
    ["Deslocamentos evitados", `${fmt(kmSaved)} km`], [isInd ? "Fornecedores conectados" : "Parceiros na mesma carga", String(coops)],
    ["Negociações", String(deals.length)], ["CO₂ evitado (estimado)", `${fmt(Math.round(kmSaved * 0.9))} kg`],
  ];
  return (
    <>
      <Title t="Relatórios" s="Indicadores calculados a partir das suas negociações." action={<Btn variant="ghost" onClick={() => window.print()}><FileText className="h-4 w-4" />Imprimir</Btn>} />
      <div className="grid gap-4 sm:grid-cols-3">{rows.map(([t, v]) => <Card key={t}><p className="text-sm text-muted-foreground">{t}</p><p className="mt-1 text-2xl font-bold">{v}</p></Card>)}</div>
      <Card className="mt-4"><h2 className="mb-4 text-lg font-semibold">Volume por material</h2>
        {Object.keys(byMat).length === 0 ? <p className="text-muted-foreground">Sem dados ainda. Conclua uma negociação para ver os números.</p> :
          <div className="space-y-3">{Object.entries(byMat).map(([m, v]) => (
            <div key={m}><div className="mb-1 flex justify-between text-sm"><span className="font-medium">{m}</span><span className="text-muted-foreground">{fmt(v)} kg</span></div>
              <div className="h-3 rounded-full bg-muted"><div className="h-3 rounded-full bg-brand" style={{ width: `${(v / max) * 100}%` }} /></div></div>))}</div>}
      </Card>
    </>
  );
}

function Config({ st, go, ops, guard, busy }: P) {
  const [name, setName] = useState(st.user!.name);
  const [saved, setSaved] = useState(false);
  const save = async () => {
    const ok = await guard(() => ops.renameMe(name));
    setSaved(ok);
  };
  return (
    <div className="max-w-xl">
      <Title t="Configurações" s="Dados da sua conta." />
      <Card>
        <Field t="Nome"><input className={inputCls} value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} /></Field>
        <p className="mt-4 text-sm text-muted-foreground">Perfil: {roleLabel[st.user!.role]}</p>
        <Btn className="mt-6" disabled={!name.trim() || busy} onClick={save}>Salvar</Btn>
        {saved && <p className="mt-3 text-sm text-primary">Salvo!</p>}
      </Card>
      <Card className="mt-4">
        <h2 className="font-semibold">Seus dados</h2>
        <p className="mt-1 text-sm text-muted-foreground">Apaga os lotes, demandas, negociações e avisos criados por este perfil. Os demais participantes continuam no ar.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Btn variant="ghost" disabled={busy} onClick={() => { if (confirm("Apagar os dados deste perfil?")) void guard(() => ops.resetMyData()).then((ok) => ok && go("inicio")); }}>Apagar meus dados</Btn>
          <Btn variant="ghost" onClick={() => ops.logout()}><LogOut className="h-4 w-4" />Sair / trocar perfil</Btn>
        </div>
      </Card>
    </div>
  );
}

/* ---------- Carrossel de materiais ---------- */
const MATERIAL_INFO: Record<string, { color: string; d: string }> = {
  PET: { color: "bg-tint-blue", d: "Garrafas de refrigerante e água." },
  PEAD: { color: "bg-brand", d: "Embalagens de produtos de limpeza." },
  PP: { color: "bg-tint-orange", d: "Potes, tampas e embalagens rígidas." },
  PE: { color: "bg-primary", d: "Sacolas e filmes plásticos." },
  "Papelão": { color: "bg-tint-orange", d: "Caixas e embalagens de papel." },
  "Alumínio": { color: "bg-tint-blue", d: "Latas de bebida e perfis." },
  Vidro: { color: "bg-brand", d: "Garrafas e potes de vidro." },
};

function MaterialCarousel({ st }: { st: State }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const total = MATERIALS.length;
  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % total), 4000);
    return () => clearInterval(t);
  }, [playing, total]);
  const pick = (i: number) => { setPlaying(false); setIndex((i + total) % total); };
  return (
    <section id="carrossel-materiais" aria-roledescription="carrossel" aria-label="Materiais recicláveis no mercado" className="carrossel-materiais mt-8">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Materiais no mercado</h2>
        <div className="flex items-center gap-1">
          <button id="carrossel-anterior" onClick={() => pick(index - 1)} aria-label="Material anterior" className="rounded-full border border-border bg-card p-2 hover:bg-muted"><ChevronLeft className="h-4 w-4" /></button>
          <button id="carrossel-pausar" onClick={() => setPlaying((p) => !p)} className="rounded-full border border-border bg-card p-2 hover:bg-muted" aria-label={playing ? "Pausar carrossel" : "Reproduzir carrossel"}>
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button id="carrossel-proximo" onClick={() => pick(index + 1)} aria-label="Próximo material" className="rounded-full border border-border bg-card p-2 hover:bg-muted"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
      <div className="overflow-hidden rounded-xl">
        <ul id="carrossel-trilho" className="carrossel-trilho flex transition-transform duration-500" style={{ transform: `translateX(-${index * 100}%)` }}>
          {MATERIALS.map((m, i) => {
            const lots = st.lots.filter((l) => l.material === m && l.status === "disponivel");
            const kg = lots.reduce((a, l) => a + l.kg, 0);
            const info = MATERIAL_INFO[m] ?? { color: "bg-primary", d: "" };
            return (
              <li key={m} className={`carrossel-slide ${i === index ? "carrossel-slide-ativo" : ""} w-full shrink-0`} aria-hidden={i !== index} aria-label={`${i + 1} de ${total}`}>
                <div className="flex items-center gap-5 rounded-xl border border-border bg-card p-5">
                  <span className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl text-primary-foreground ${info.color}`}><Recycle className="h-8 w-8" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xl font-bold">{m}</p>
                    <p className="text-sm text-muted-foreground">{info.d}</p>
                    <p className="mt-2 text-sm"><strong>{fmt(kg)} kg</strong> disponíveis em {lots.length} {lots.length === 1 ? "lote" : "lotes"}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <div id="carrossel-indicadores" className="carrossel-indicadores mt-3 flex justify-center gap-2">
        {MATERIALS.map((m, i) => (
          <button key={m} onClick={() => pick(i)} aria-label={`Ver ${m}`} aria-current={i === index ? "true" : undefined}
            className={`carrossel-indicador h-2.5 rounded-full transition-all ${i === index ? "carrossel-indicador-ativo dot-active w-6 bg-primary" : "w-2.5 bg-border hover:bg-muted-foreground"}`} />
        ))}
      </div>
    </section>
  );
}
