import { useSyncExternalStore } from "react";

export type Role = "industria" | "cooperativa" | "catador";
export const MATERIALS = ["PET", "PEAD", "PP", "PE", "Papelão", "Alumínio", "Vidro"] as const;
export const STAGES = ["Coleta", "Triagem", "Transporte", "Indústria", "Transformação"] as const;

export type Lot = {
  id: string; owner: string; material: string; kg: number; quality: number; km: number;
  location: string; date: string; price: number; transport: boolean; status: "disponivel" | "reservado" | "vendido";
};
export type Demand = { id: string; owner: string; material: string; kg: number; minQuality: number; location: string; createdAt: string; status: "ativa" | "negociando" | "concluida" };
export type Deal = { id: string; demandId: string; industry: string; material: string; lots: { lotId: string; owner: string; kg: number; km: number; price: number }[]; stage: number; createdAt: string };
export type Notice = { id: string; text: string; read: boolean };
export type State = { user: { role: Role; name: string } | null; lots: Lot[]; demands: Demand[]; deals: Deal[]; notices: Notice[] };

export const uid = () => Math.random().toString(36).slice(2, 9);
const today = () => new Date().toLocaleDateString("pt-BR");

export const seed = (): State => ({
  user: null,
  lots: [
    { id: "l1", owner: "Cooperativa A", material: "PET", kg: 800, quality: 85, km: 6, location: "Campo Grande", date: "20/11/2026", price: 2.1, transport: true, status: "disponivel" },
    { id: "l2", owner: "Cooperativa B", material: "PET", kg: 700, quality: 90, km: 12, location: "Boa Viagem", date: "21/11/2026", price: 2.2, transport: true, status: "disponivel" },
    { id: "l3", owner: "Cooperativa C", material: "PET", kg: 500, quality: 88, km: 18, location: "Afogados", date: "22/11/2026", price: 2.0, transport: false, status: "disponivel" },
    { id: "l4", owner: "Cooperativa A", material: "Papelão", kg: 1200, quality: 92, km: 6, location: "Campo Grande", date: "20/11/2026", price: 0.8, transport: true, status: "disponivel" },
    { id: "l5", owner: "José (catador)", material: "PEAD", kg: 600, quality: 88, km: 9, location: "Casa Amarela", date: "19/11/2026", price: 1.9, transport: true, status: "disponivel" },
    { id: "l6", owner: "Cooperativa B", material: "PP", kg: 400, quality: 70, km: 12, location: "Boa Viagem", date: "23/11/2026", price: 1.5, transport: false, status: "disponivel" },
  ],
  demands: [
    { id: "d1", owner: "Wise Plásticos", material: "PET", kg: 2000, minQuality: 80, location: "Recife - PE", createdAt: "08/10/2026", status: "ativa" },
    { id: "d2", owner: "Wise Plásticos", material: "PEAD", kg: 500, minQuality: 85, location: "Recife - PE", createdAt: "05/10/2026", status: "ativa" },
  ],
  deals: [],
  notices: [{ id: "n1", text: "Bem-vindo ao Reciclo! Cadastre uma demanda ou um lote para começar.", read: false }],
});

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

/** Rota: coleta da cooperativa mais próxima para a mais distante, depois entrega na indústria. */
export const routeStops = (lots: { owner: string; km: number; kg: number }[]) => [...lots].sort((a, b) => a.km - b.km);
export const routeKm = (lots: { km: number }[]) => (lots.length ? Math.max(...lots.map((l) => l.km)) * 2 : 0);
/** Km que seriam rodados se cada lote fosse buscado separadamente (ida e volta). */
export const separateKm = (lots: { km: number }[]) => lots.reduce((a, l) => a + l.km * 2, 0);

const KEY = "reciclo-state-v1";
let state: State = seed();
let loaded = false;
const subs = new Set<() => void>();
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { const raw = localStorage.getItem(KEY); if (raw) state = JSON.parse(raw); } catch { /* ignore */ }
}
export function setState(fn: (s: State) => State) {
  load();
  state = fn(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
  subs.forEach((f) => f());
}
const serverSnap = seed();
export function useStore() {
  return useSyncExternalStore(
    (f) => { subs.add(f); return () => subs.delete(f); },
    () => { load(); return state; },
    () => serverSnap,
  );
}
export const notify = (s: State, text: string): State => ({ ...s, notices: [{ id: uid(), text, read: false }, ...s.notices] });

export function createDeal(s: State, demand: Demand): State {
  const m = matchDemand(demand, s.lots);
  if (!m.picked.length) return s;
  const ids = new Set(m.picked.map((p) => p.lot.id));
  const deal: Deal = {
    id: uid(), demandId: demand.id, industry: demand.owner, material: demand.material, stage: 0, createdAt: today(),
    lots: m.picked.map((p) => ({ lotId: p.lot.id, owner: p.lot.owner, kg: p.kg, km: p.lot.km, price: p.lot.price })),
  };
  return notify({
    ...s,
    deals: [deal, ...s.deals],
    demands: s.demands.map((d) => (d.id === demand.id ? { ...d, status: "negociando" } : d)),
    lots: s.lots.map((l) => (ids.has(l.id) ? { ...l, status: "reservado" } : l)),
  }, `Negociação de ${demand.material} iniciada com ${deal.lots.length} fornecedor(es).`);
}

export function advanceDeal(s: State, id: string): State {
  const deal = s.deals.find((d) => d.id === id);
  if (!deal || deal.stage >= STAGES.length - 1) return s;
  const stage = deal.stage + 1;
  const done = stage === STAGES.length - 1;
  const ids = new Set(deal.lots.map((l) => l.lotId));
  return notify({
    ...s,
    deals: s.deals.map((d) => (d.id === id ? { ...d, stage } : d)),
    demands: done ? s.demands.map((d) => (d.id === deal.demandId ? { ...d, status: "concluida" } : d)) : s.demands,
    lots: done ? s.lots.map((l) => (ids.has(l.id) ? { ...l, status: "vendido" } : l)) : s.lots,
  }, `Lote de ${deal.material} avançou para "${STAGES[stage]}".`);
}
