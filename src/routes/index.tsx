import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  Recycle, Home, ClipboardList, Target, Handshake, FileText, Settings, Bell,
  Factory, Users, User, ChevronDown, MapPin, ArrowLeft, DollarSign, Package, Truck, Leaf,
} from "lucide-react";
import recife from "@/assets/recife.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Reciclo — Protótipo navegável" },
      { name: "description", content: "Protótipo navegável do Reciclo: conectando resíduos a um futuro melhor em Recife." },
      { property: "og:title", content: "Reciclo — Protótipo navegável" },
      { property: "og:description", content: "Marketplace de recicláveis entre indústrias, cooperativas e catadores." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Screen = "login" | "inicio" | "demandas" | "matches" | "detalhes" | "rota";

const coops = [
  { name: "Cooperativa A", kg: 800, q: 85, km: 6, score: 92, tint: "bg-brand" },
  { name: "Cooperativa B", kg: 700, q: 90, km: 12, score: 90, tint: "bg-tint-blue" },
  { name: "Cooperativa C", kg: 500, q: 88, km: 18, score: 87, tint: "bg-tint-orange" },
];

function Index() {
  const [screen, setScreen] = useState<Screen>("login");
  const [demand, setDemand] = useState({ material: "PET", kg: "2000", q: "80", loc: "Recife - PE" });

  if (screen === "login") return <Login onPick={() => setScreen("inicio")} />;

  return (
    <Shell active={screen} go={setScreen}>
      {screen === "inicio" && <Dashboard go={setScreen} demand={demand} />}
      {screen === "demandas" && <DemandForm demand={demand} setDemand={setDemand} go={setScreen} />}
      {screen === "matches" && <Matches demand={demand} go={setScreen} />}
      {screen === "detalhes" && <Details demand={demand} go={setScreen} />}
      {screen === "rota" && <Route_ go={setScreen} />}
    </Shell>
  );
}

function Login({ onPick }: { onPick: () => void }) {
  const roles = [
    { icon: Factory, t: "Indústria", d: "Compre materiais recicláveis" },
    { icon: Users, t: "Cooperativa", d: "Comercialize seus materiais" },
    { icon: User, t: "Catador", d: "Cadastre seus materiais" },
  ];
  return (
    <div className="min-h-screen grid md:grid-cols-[1fr_1fr] bg-card">
      <div className="flex flex-col items-center justify-center px-8 py-12">
        <Recycle className="h-24 w-24 text-brand" strokeWidth={2.2} />
        <h1 className="mt-4 text-5xl font-extrabold tracking-tight text-primary">RECICLO</h1>
        <p className="mt-3 text-center text-lg text-primary/80">Conectando resíduos<br />a um futuro melhor</p>
        <div className="mt-10 w-full max-w-md space-y-3">
          {roles.map((r) => (
            <button key={r.t} onClick={onPick}
              className="group flex w-full items-center gap-4 rounded-xl border border-border bg-card p-4 text-left transition hover:border-brand hover:bg-accent">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-muted text-primary group-hover:bg-card">
                <r.icon className="h-7 w-7" />
              </span>
              <span>
                <span className="block font-semibold">{r.t}</span>
                <span className="text-sm text-muted-foreground">{r.d}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="mt-8 text-sm text-muted-foreground">Já tem uma conta? <button onClick={onPick} className="font-semibold text-brand">Faça login</button></p>
      </div>
      <div className="relative hidden md:block">
        <img src={recife} alt="Vista aérea de Recife" width={768} height={1152} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-sidebar via-sidebar/30 to-transparent" />
        <p className="absolute bottom-12 right-10 text-right text-3xl font-semibold leading-tight text-primary-foreground">
          Juntos <Leaf className="inline h-7 w-7 text-brand" /><br />por uma Recife<br /><span className="text-2xl font-normal">mais sustentável</span>
        </p>
      </div>
    </div>
  );
}

function Shell({ active, go, children }: { active: Screen; go: (s: Screen) => void; children: ReactNode }) {
  const nav: { k: Screen; t: string; i: typeof Home }[] = [
    { k: "inicio", t: "Início", i: Home },
    { k: "demandas", t: "Demandas", i: ClipboardList },
    { k: "matches", t: "Matches", i: Target },
    { k: "rota", t: "Negociações", i: Handshake },
  ];
  const isActive = (k: Screen) => active === k || (k === "matches" && active === "detalhes");
  return (
    <div className="flex min-h-screen bg-background">
      <aside className="flex w-64 shrink-0 flex-col bg-sidebar p-5 text-sidebar-foreground">
        <button onClick={() => go("login")} className="flex items-center gap-2 text-xl font-bold text-primary-foreground">
          <Recycle className="h-7 w-7" /> RECICLO
        </button>
        <nav className="mt-8 space-y-1">
          {nav.map((n) => (
            <button key={n.k} onClick={() => go(n.k)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${isActive(n.k) ? "bg-sidebar-accent text-primary-foreground" : "hover:bg-sidebar-accent/60"}`}>
              <n.i className="h-5 w-5" /> {n.t}
            </button>
          ))}
          {[{ t: "Relatórios", i: FileText }, { t: "Configurações", i: Settings }].map((n) => (
            <div key={n.t} className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium opacity-60"><n.i className="h-5 w-5" /> {n.t}</div>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-card font-bold text-primary">W</span>
          <div><p className="text-sm font-semibold text-primary-foreground">Wise Plásticos</p><p className="text-xs">Indústria</p></div>
        </div>
      </aside>
      <main className="relative flex-1 px-10 py-8">
        <div className="absolute right-10 top-8 flex items-center gap-4">
          <span className="relative"><Bell className="h-5 w-5" /><span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-destructive" /></span>
          <span className="grid h-10 w-10 place-items-center rounded-full bg-primary font-bold text-primary-foreground">W</span>
        </div>
        <div className="mx-auto max-w-4xl">{children}</div>
      </main>
    </div>
  );
}

const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`rounded-xl border border-border bg-card p-5 ${className}`}>{children}</div>
);
const Badge = ({ children }: { children: ReactNode }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-sm font-medium text-accent-foreground">
    <span className="h-2 w-2 rounded-full bg-brand" />{children}
  </span>
);
const PrimaryBtn = (p: { children: ReactNode; onClick: () => void }) => (
  <button onClick={p.onClick} className="w-full rounded-lg bg-primary py-3.5 font-semibold text-primary-foreground transition hover:bg-primary/90">{p.children}</button>
);
const Title = ({ t, s }: { t: ReactNode; s: string }) => (
  <div className="mb-6"><h1 className="text-2xl font-bold">{t}</h1><p className="mt-1 text-muted-foreground">{s}</p></div>
);
const fmt = (n: string | number) => Number(n).toLocaleString("pt-BR");

function Dashboard({ go, demand }: { go: (s: Screen) => void; demand: typeof initialDemand }) {
  const stats = [
    { t: "Demandas ativas", v: "2", i: ClipboardList, to: "demandas" as Screen },
    { t: "Matches encontrados", v: "3", i: Target, to: "matches" as Screen },
    { t: "Material em negociação", v: "1.200 kg", i: Package, to: "detalhes" as Screen },
    { t: "Economia estimada", v: "R$ 3.480", i: DollarSign, to: "detalhes" as Screen },
  ];
  return (
    <>
      <Title t={<><span className="text-primary">Olá,</span> Wise Plásticos</>} s="Aqui está um resumo da sua operação." />
      <div className="grid grid-cols-2 gap-4">
        {stats.map((s) => (
          <button key={s.t} onClick={() => go(s.to)} className="flex items-start justify-between rounded-xl border border-border bg-card p-5 text-left transition hover:border-brand">
            <div><p className="text-sm text-muted-foreground">{s.t}</p><p className="mt-2 text-3xl font-bold">{s.v}</p></div>
            <span className="grid h-12 w-12 place-items-center rounded-lg bg-accent text-brand"><s.i className="h-6 w-6" /></span>
          </button>
        ))}
      </div>
      <div className="mt-8 mb-3 flex justify-between"><h2 className="text-lg font-semibold">Demandas recentes</h2><button onClick={() => go("matches")} className="text-sm font-semibold text-primary">Ver todas</button></div>
      <button onClick={() => go("matches")} className="w-full text-left">
        <Card className="flex items-center gap-4 transition hover:border-brand">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground"><Recycle className="h-5 w-5" /></span>
          <div className="flex-1"><p className="font-semibold">{demand.material}</p><p className="text-sm text-muted-foreground">{fmt(demand.kg)} kg • Qualidade mín. {demand.q}%</p></div>
          <div className="text-right"><Badge>Ativo</Badge><p className="mt-1 text-sm text-muted-foreground">08/10/2026</p></div>
        </Card>
      </button>
      <h2 className="mt-8 mb-3 text-lg font-semibold">Materiais disponíveis (match)</h2>
      <Card className="divide-y divide-border p-0">
        {[["PET", "1.800 kg", "85%", "bg-tint-blue"], ["Papelão", "1.200 kg", "92%", "bg-tint-orange"], ["PEAD", "600 kg", "88%", "bg-brand"]].map(([m, k, p, c]) => (
          <button key={m} onClick={() => go("matches")} className="grid w-full grid-cols-3 items-center px-5 py-4 text-left hover:bg-muted">
            <span className="flex items-center gap-3 font-semibold"><span className={`grid h-10 w-10 place-items-center rounded-full ${c} text-primary-foreground`}><Recycle className="h-5 w-5" /></span>{m}</span>
            <span className="text-muted-foreground">{k}</span><span className="text-muted-foreground">{p}</span>
          </button>
        ))}
      </Card>
    </>
  );
}

const initialDemand = { material: "PET", kg: "2000", q: "80", loc: "Recife - PE" };

function DemandForm({ demand, setDemand, go }: { demand: typeof initialDemand; setDemand: (d: typeof initialDemand) => void; go: (s: Screen) => void }) {
  const [d, setD] = useState(demand);
  const input = "w-full rounded-lg border border-input bg-muted px-4 py-3 outline-none focus:border-brand";
  const Label = ({ t }: { t: string }) => <label className="mb-2 mt-6 block font-medium">{t} <span className="text-destructive">*</span></label>;
  return (
    <div className="max-w-xl">
      <Title t="Cadastrar Demanda" s="Informe os materiais que você deseja comprar." />
      <Label t="Material" />
      <div className="relative">
        <select value={d.material} onChange={(e) => setD({ ...d, material: e.target.value })} className={`${input} appearance-none`}>
          {["PET", "PEAD", "Papelão", "Alumínio", "Vidro"].map((m) => <option key={m}>{m}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute right-4 top-3.5 h-5 w-5" />
      </div>
      <Label t="Quantidade (kg)" /><input className={input} type="number" value={d.kg} onChange={(e) => setD({ ...d, kg: e.target.value })} />
      <Label t="Qualidade mínima (%)" /><input className={input} type="number" value={d.q} onChange={(e) => setD({ ...d, q: e.target.value })} />
      <Label t="Localização" />
      <div className="relative"><input className={input} value={d.loc} onChange={(e) => setD({ ...d, loc: e.target.value })} /><MapPin className="absolute right-4 top-3.5 h-5 w-5" /></div>
      <div className="mt-10"><PrimaryBtn onClick={() => { setDemand(d); go("matches"); }}>Cadastrar Demanda</PrimaryBtn></div>
      <button onClick={() => go("inicio")} className="mt-4 w-full font-semibold text-primary">Cancelar</button>
    </div>
  );
}

function CoopRow({ c }: { c: (typeof coops)[number] }) {
  return (
    <div className="flex items-center gap-4 py-4">
      <span className={`grid h-14 w-14 place-items-center rounded-full ${c.tint} text-primary-foreground ring-4 ring-muted`}><Recycle className="h-6 w-6" /></span>
      <div className="flex-1"><p className="font-semibold">{c.name}</p><p className="text-sm text-muted-foreground">{c.kg} kg • {c.q}% • {c.km} km</p></div>
      <Badge>{c.score}%</Badge>
    </div>
  );
}

function Matches({ demand, go }: { demand: typeof initialDemand; go: (s: Screen) => void }) {
  return (
    <>
      <Title t="Matches encontrados" s="Com base na sua demanda, encontramos as melhores cooperativas para você." />
      <Card className="flex items-center gap-4">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground"><Recycle className="h-5 w-5" /></span>
        <div className="flex-1"><p className="font-semibold">Demanda: {demand.material}</p><p className="text-sm text-muted-foreground">{fmt(demand.kg)} kg • Qualidade mín. {demand.q}%</p></div>
        <Badge>Ativa</Badge>
      </Card>
      <Card className="mt-4 divide-y divide-border py-1">{coops.map((c) => <CoopRow key={c.name} c={c} />)}</Card>
      <Card className="mt-4">
        <p className="mb-4 text-muted-foreground">Total disponível: <b className="text-foreground">{fmt(coops.reduce((a, c) => a + c.kg, 0))} kg</b></p>
        <PrimaryBtn onClick={() => go("detalhes")}>Ver detalhes do match</PrimaryBtn>
      </Card>
    </>
  );
}

function Details({ demand, go }: { demand: typeof initialDemand; go: (s: Screen) => void }) {
  return (
    <>
      <button onClick={() => go("matches")} className="mb-2 flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Voltar</button>
      <Title t="Detalhes do Match" s="Resumo da combinação entre sua demanda e as cooperativas." />
      <Card className="flex items-center gap-5">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-muted text-brand"><Factory className="h-8 w-8" /></span>
        <div><p className="text-sm text-muted-foreground">Indústria</p><p className="text-lg font-semibold">Wise Plásticos</p><p className="text-sm text-muted-foreground">{demand.material} • {fmt(demand.kg)} kg • Qualidade mín. {demand.q}%</p></div>
      </Card>
      <div className="mt-4 grid grid-cols-[1fr_220px] gap-4">
        <Card><h2 className="text-lg font-semibold">Cooperativas selecionadas</h2><div className="divide-y divide-border">{coops.map((c) => <CoopRow key={c.name} c={c} />)}</div></Card>
        <Card className="flex flex-col items-center justify-center text-center">
          <div className="grid h-32 w-32 place-items-center rounded-full" style={{ background: "conic-gradient(var(--primary) 92%, var(--border) 0)" }}>
            <div className="grid h-[108px] w-[108px] place-items-center rounded-full bg-card text-3xl font-bold">92%</div>
          </div>
          <p className="mt-3 text-primary">Compatibilidade total</p>
        </Card>
      </div>
      <Card className="mt-4">
        <div className="mb-5 grid grid-cols-3">
          <div><p className="text-sm text-muted-foreground">Valor estimado</p><p className="text-lg font-semibold">R$ 3.480</p></div>
          <div><p className="text-sm text-muted-foreground">Tempo de coleta</p><p className="text-lg font-semibold">2 dias</p></div>
          <div><p className="text-sm text-muted-foreground">Status</p><Badge>Confirmado</Badge></div>
        </div>
        <PrimaryBtn onClick={() => go("rota")}>Ver rota logística</PrimaryBtn>
      </Card>
    </>
  );
}

function Route_({ go }: { go: (s: Screen) => void }) {
  const stops = ["Cooperativa A — 6 km", "Cooperativa B — 12 km", "Cooperativa C — 18 km", "Wise Plásticos — entrega"];
  return (
    <>
      <button onClick={() => go("detalhes")} className="mb-2 flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Voltar</button>
      <Title t="Rota logística" s="Coleta otimizada em Recife - PE · previsão de 2 dias." />
      <Card>
        <ol className="relative ml-4 border-l-2 border-dashed border-brand">
          {stops.map((s, i) => (
            <li key={s} className="mb-8 ml-6 last:mb-0">
              <span className="absolute -left-[17px] grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground">{i === 3 ? <Factory className="h-4 w-4" /> : <Truck className="h-4 w-4" />}</span>
              <p className="pt-1 font-semibold">{s}</p>
              <p className="text-sm text-muted-foreground">Parada {i + 1}</p>
            </li>
          ))}
        </ol>
      </Card>
      <div className="mt-6"><PrimaryBtn onClick={() => go("inicio")}>Confirmar e voltar ao início</PrimaryBtn></div>
    </>
  );
}
