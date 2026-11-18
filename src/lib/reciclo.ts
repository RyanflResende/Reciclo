export type Role = "industria" | "cooperativa" | "catador";
export const MATERIALS = ["PET", "PEAD", "PP", "PE", "Papelão", "Alumínio", "Vidro"] as const;
export const STAGES = ["Coleta", "Triagem", "Transporte", "Indústria", "Transformação"] as const;
export const LAST_STAGE = STAGES.length - 1;

export type Lot = {
  id: string;
  ownerId: string;
  owner: string;
  material: string;
  kg: number;
  quality: number;
  km: number;
  location: string;
  date: string;
  price: number;
  transport: boolean;
  status: "disponivel" | "reservado" | "vendido";
};

export type Demand = {
  id: string;
  ownerId: string;
  owner: string;
  material: string;
  kg: number;
  minQuality: number;
  location: string;
  createdAt: string;
  status: "ativa" | "negociando" | "concluida";
};

export type DealLot = { lotId: string; ownerId: string; owner: string; kg: number; km: number; price: number };

export type Deal = {
  id: string;
  demandId: string;
  industryId: string;
  industry: string;
  material: string;
  stage: number;
  createdAt: string;
  lots: DealLot[];
};

export type Notice = { id: string; text: string; read: boolean };
export type Session = { id: string; role: Role; name: string };
export type State = { user: Session | null; lots: Lot[]; demands: Demand[]; deals: Deal[]; notices: Notice[] };

/** Data ISO (2026-11-20) para o formato exibido no app (20/11/2026). */
export const fmtDate = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
};

/** Data do app (20/11/2026) para ISO (2026-11-20). Retorna null se não for uma data válida. */
export const isoDate = (br: string) => {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(br.trim());
  if (!m) return null;
  const d = m[1] ?? "";
  const mo = m[2] ?? "";
  const y = m[3] ?? "";
  const iso = `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10) === iso ? iso : null;
};

export const todayIso = () => new Date().toISOString().slice(0, 10);

/** Score 0-100: qualidade pesa 60%, proximidade 40% (0 km = 100, 30 km ou mais = 0). */
export const lotScore = (l: Pick<Lot, "quality" | "km">) =>
  Math.round(l.quality * 0.6 + Math.max(0, 100 - (l.km / 30) * 100) * 0.4);

/** Lotes compatíveis (mesmo material, qualidade >= mínima, disponíveis), escolhidos pelo melhor score até cobrir a quantidade. */
export function matchDemand(d: Pick<Demand, "material" | "kg" | "minQuality">, lots: Lot[]) {
  const candidates = lots
    .filter((l) => l.status === "disponivel" && l.material === d.material && l.quality >= d.minQuality)
    .map((l) => ({ lot: l, score: lotScore(l) }))
    .sort((a, b) => b.score - a.score);
  const picked: { lot: Lot; score: number; kg: number }[] = [];
  let left = d.kg;
  for (const c of candidates) {
    if (left <= 0) break;
    const kg = Math.min(c.lot.kg, left);
    picked.push({ ...c, kg });
    left -= kg;
  }
  const total = d.kg - Math.max(0, left);
  const coverage = d.kg ? Math.round((total / d.kg) * 100) : 0;
  const avgScore = picked.length ? Math.round(picked.reduce((a, p) => a + p.score, 0) / picked.length) : 0;
  const value = picked.reduce((a, p) => a + p.kg * p.lot.price, 0);
  return { picked, total, coverage, compat: Math.round(avgScore * (coverage / 100)), value };
}

/** Itens enviados para a base ao iniciar uma negociação: só o lote e a quantidade usada dele. */
export const buildDealItems = (
  d: Pick<Demand, "material" | "kg" | "minQuality">,
  lots: Lot[],
): { lot_id: string; kg: number }[] => matchDemand(d, lots).picked.map((p) => ({ lot_id: p.lot.id, kg: p.kg }));

/** Rota: coleta da cooperativa mais próxima para a mais distante, depois entrega na indústria. */
export const routeStops = (lots: { owner: string; km: number; kg: number }[]) => [...lots].sort((a, b) => a.km - b.km);
export const routeKm = (lots: { km: number }[]) => (lots.length ? Math.max(...lots.map((l) => l.km)) * 2 : 0);
/** Km que seriam rodados se cada lote fosse buscado separadamente (ida e volta). */
export const separateKm = (lots: { km: number }[]) => lots.reduce((a, l) => a + l.km * 2, 0);
