import { describe, expect, it } from "vitest";
import {
  LAST_STAGE, STAGES, buildDealItems, isoDate, matchDemand, routeKm, separateKm, type Lot,
} from "@/lib/reciclo";

const lots: Lot[] = [
  { id: "l1", ownerId: "u2", owner: "Cooperativa A", material: "PET", kg: 800, quality: 85, km: 6, location: "Campo Grande", date: "20/11/2026", price: 2.1, transport: true, status: "disponivel" },
  { id: "l2", ownerId: "u3", owner: "Cooperativa B", material: "PET", kg: 700, quality: 90, km: 12, location: "Boa Viagem", date: "21/11/2026", price: 2.2, transport: true, status: "disponivel" },
  { id: "l3", ownerId: "u4", owner: "Cooperativa C", material: "PET", kg: 500, quality: 88, km: 18, location: "Afogados", date: "22/11/2026", price: 2.0, transport: false, status: "disponivel" },
  { id: "l4", ownerId: "u5", owner: "José", material: "PEAD", kg: 600, quality: 88, km: 9, location: "Casa Amarela", date: "19/11/2026", price: 1.9, transport: true, status: "disponivel" },
  { id: "l5", ownerId: "u6", owner: "Cooperativa D", material: "PP", kg: 400, quality: 70, km: 12, location: "Boa Viagem", date: "23/11/2026", price: 1.5, transport: false, status: "disponivel" },
  { id: "l6", ownerId: "u7", owner: "Cooperativa E", material: "PET", kg: 900, quality: 95, km: 3, location: "Recife Central", date: "24/11/2026", price: 2.4, transport: true, status: "reservado" },
];

describe("Reciclo matching", () => {
  it("combina Cooperativas A, B e C para cobrir 2.000 kg de PET", () => {
    const m = matchDemand({ material: "PET", kg: 2000, minQuality: 80 }, lots);
    expect(m.total).toBe(2000);
    expect(m.coverage).toBe(100);
    expect(m.picked.map((p) => p.lot.owner).sort()).toEqual(["Cooperativa A", "Cooperativa B", "Cooperativa C"]);
  });

  it("não usa lote já reservado", () => {
    const m = matchDemand({ material: "PET", kg: 2000, minQuality: 80 }, lots);
    expect(m.picked.some((p) => p.lot.id === "l6")).toBe(false);
  });

  it("ignora lotes abaixo da qualidade mínima", () => {
    expect(matchDemand({ material: "PP", kg: 100, minQuality: 80 }, lots).picked).toHaveLength(0);
  });

  it("cobre só o que existe quando a demanda é maior que a oferta", () => {
    const m = matchDemand({ material: "PET", kg: 3000, minQuality: 80 }, lots);
    expect(m.total).toBe(2000);
    expect(m.coverage).toBe(67);
  });

  it("nunca tira de um lote mais do que ele tem", () => {
    const m = matchDemand({ material: "PET", kg: 1000, minQuality: 80 }, lots);
    for (const p of m.picked) expect(p.kg).toBeLessThanOrEqual(p.lot.kg);
    expect(m.total).toBe(1000);
  });

  it("itens da negociação trazem só lote e quilos, somando o total casado", () => {
    const items = buildDealItems({ material: "PET", kg: 2000, minQuality: 80 }, lots);
    expect(items).toHaveLength(3);
    expect(items.reduce((a, i) => a + i.kg, 0)).toBe(2000);
    expect(Object.keys(items[0]!).sort()).toEqual(["kg", "lot_id"]);
  });

  it("rota consolidada roda menos km que coletas separadas", () => {
    const stops = [{ km: 6 }, { km: 12 }, { km: 18 }];
    expect(routeKm(stops)).toBe(36);
    expect(separateKm(stops)).toBe(72);
  });

  it("última etapa da rastreabilidade é Transformação", () => {
    expect(STAGES).toHaveLength(5);
    expect(STAGES[LAST_STAGE]).toBe("Transformação");
  });

  it("converte a data do app para ISO e rejeita datas inválidas", () => {
    expect(isoDate("20/11/2026")).toBe("2026-11-20");
    expect(isoDate("1/9/2026")).toBe("2026-09-01");
    expect(isoDate("31/02/2026")).toBeNull();
    expect(isoDate("2026-11-20")).toBeNull();
    expect(isoDate("")).toBeNull();
  });
});
