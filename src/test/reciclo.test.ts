import { describe, expect, it } from "vitest";
import { advanceDeal, createDeal, matchDemand, routeKm, separateKm, seed, STAGES } from "@/lib/reciclo";

describe("Reciclo matching", () => {
  it("combina Cooperativas A, B e C para cobrir 2.000 kg de PET", () => {
    const m = matchDemand({ material: "PET", kg: 2000, minQuality: 80 }, seed().lots);
    expect(m.total).toBe(2000);
    expect(m.picked.map((p) => p.lot.owner).sort()).toEqual(["Cooperativa A", "Cooperativa B", "Cooperativa C"]);
  });
  it("ignora lotes abaixo da qualidade mínima", () => {
    expect(matchDemand({ material: "PP", kg: 100, minQuality: 80 }, seed().lots).picked).toHaveLength(0);
  });
  it("rota consolidada roda menos km que coletas separadas", () => {
    const lots = [{ km: 6 }, { km: 12 }, { km: 18 }];
    expect(routeKm(lots)).toBe(36);
    expect(separateKm(lots)).toBe(72);
  });
  it("negociação reserva lotes e ao fim marca como vendidos", () => {
    let s = seed();
    s = createDeal(s, s.demands[0]!);
    expect(s.lots.find((l) => l.id === "l1")?.status).toBe("reservado");
    for (let i = 0; i < STAGES.length; i++) s = advanceDeal(s, s.deals[0]!.id);
    expect(s.lots.find((l) => l.id === "l1")?.status).toBe("vendido");
    expect(s.demands[0]!.status).toBe("concluida");
  });
});
