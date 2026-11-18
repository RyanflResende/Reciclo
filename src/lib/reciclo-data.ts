import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  fmtDate,
  todayIso,
  type Deal,
  type Demand,
  type Lot,
  type Notice,
  type Role,
  type State,
} from "./reciclo";

const KEY = ["reciclo", "data"] as const;
const SESSION_KEY = "reciclo-session-v1";

type ParticipantRow = { id: string; name: string };
type RoleRow = { participant_id: string; role: Role };
type LotRow = {
  id: string;
  owner_id: string;
  material: string;
  kg: number;
  quality: number;
  km: number;
  location: string;
  available_on: string;
  price: number | string;
  transport: boolean;
  status: string;
};
type DemandRow = {
  id: string;
  owner_id: string;
  material: string;
  kg: number;
  min_quality: number;
  location: string;
  created_on: string;
  status: string;
};
type DealRow = {
  id: string;
  demand_id: string;
  industry_id: string;
  material: string;
  stage: number;
  created_on: string;
};
type DealLotRow = { id: string; deal_id: string; lot_id: string; kg: number; km: number; price: number | string };
type NoticeRow = { id: string; participant_id: string | null; message: string; is_read: boolean };

type Raw = {
  participants: ParticipantRow[];
  roles: RoleRow[];
  lots: LotRow[];
  demands: DemandRow[];
  deals: DealRow[];
  dealLots: DealLotRow[];
  notices: NoticeRow[];
};

const EMPTY: Raw = {
  participants: [],
  roles: [],
  lots: [],
  demands: [],
  deals: [],
  dealLots: [],
  notices: [],
};

async function fetchAll(): Promise<Raw> {
  const [participants, roles, lots, demands, deals, dealLots, notices] = await Promise.all([
    supabase.from("participants").select("id, name").order("name"),
    supabase.from("participant_roles").select("participant_id, role"),
    supabase.from("lots").select("*").order("created_at"),
    supabase.from("demands").select("*").order("created_at"),
    supabase.from("deals").select("*").order("created_at"),
    supabase.from("deal_lots").select("*"),
    supabase.from("notices").select("*").order("created_at", { ascending: false }),
  ]);
  for (const r of [participants, roles, lots, demands, deals, dealLots, notices]) {
    if (r.error) throw new Error(r.error.message);
  }
  return {
    participants: (participants.data ?? []) as ParticipantRow[],
    roles: (roles.data ?? []) as RoleRow[],
    lots: (lots.data ?? []) as LotRow[],
    demands: (demands.data ?? []) as DemandRow[],
    deals: (deals.data ?? []) as DealRow[],
    dealLots: (dealLots.data ?? []) as DealLotRow[],
    notices: (notices.data ?? []) as NoticeRow[],
  };
}

/** Monta o estado que a interface usa a partir das linhas da base. */
export function buildState(raw: Raw, sessionId: string | null): State {
  const names = new Map(raw.participants.map((p) => [p.id, p.name]));
  const roles = new Map(raw.roles.map((r) => [r.participant_id, r.role]));

  const lots: Lot[] = raw.lots.map((l) => ({
    id: l.id,
    ownerId: l.owner_id,
    owner: names.get(l.owner_id) ?? "—",
    material: l.material,
    kg: l.kg,
    quality: l.quality,
    km: l.km,
    location: l.location,
    date: fmtDate(l.available_on),
    price: Number(l.price),
    transport: l.transport,
    status: (l.status as Lot["status"]) ?? "disponivel",
  }));

  const demands: Demand[] = raw.demands.map((d) => ({
    id: d.id,
    ownerId: d.owner_id,
    owner: names.get(d.owner_id) ?? "—",
    material: d.material,
    kg: d.kg,
    minQuality: d.min_quality,
    location: d.location,
    createdAt: fmtDate(d.created_on),
    status: (d.status as Demand["status"]) ?? "ativa",
  }));

  const deals: Deal[] = raw.deals.map((de) => ({
    id: de.id,
    demandId: de.demand_id,
    industryId: de.industry_id,
    industry: names.get(de.industry_id) ?? "—",
    material: de.material,
    stage: de.stage,
    createdAt: fmtDate(de.created_on),
    lots: raw.dealLots
      .filter((dl) => dl.deal_id === de.id)
      .map((dl) => {
        const lot = lots.find((l) => l.id === dl.lot_id);
        return {
          lotId: dl.lot_id,
          ownerId: lot?.ownerId ?? "",
          owner: lot?.owner ?? "—",
          kg: dl.kg,
          km: dl.km,
          price: Number(dl.price),
        };
      }),
  }));

  const notices: Notice[] = raw.notices
    .filter((n) => !n.participant_id || n.participant_id === sessionId)
    .map((n) => ({ id: n.id, text: n.message, read: n.is_read }));

  const me = sessionId ? raw.participants.find((p) => p.id === sessionId) : undefined;
  const user = me ? { id: me.id, role: roles.get(me.id) ?? "catador", name: me.name } : null;

  return { user, lots, demands, deals, notices };
}

export const recicloDataOptions = queryOptions({
  queryKey: KEY,
  queryFn: fetchAll,
  staleTime: 20_000,
});

export type LotInput = {
  material: string;
  kg: number;
  quality: number;
  km: number;
  location: string;
  availableOn: string;
  price: number;
  transport: boolean;
};

export type DemandInput = { material: string; kg: number; minQuality: number; location: string };

export type Ops = {
  enter: (role: Role, name: string) => Promise<void>;
  logout: () => void;
  retry: () => void;
  createDemand: (input: DemandInput) => Promise<string | null>;
  deleteDemand: (id: string) => Promise<void>;
  createLot: (input: LotInput) => Promise<void>;
  updateLot: (id: string, input: LotInput) => Promise<void>;
  deleteLot: (id: string) => Promise<void>;
  startDeal: (demandId: string, items: { lot_id: string; kg: number }[]) => Promise<void>;
  advanceDeal: (dealId: string) => Promise<void>;
  markNoticesRead: () => Promise<void>;
  clearNotices: () => Promise<void>;
  renameMe: (name: string) => Promise<void>;
  resetMyData: () => Promise<void>;
};

function fail(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export function useRecicloData() {
  const queryClient = useQueryClient();
  const query = useQuery(recicloDataOptions);
  const [sessionId, setSessionId] = useState<string | null>(null);

  useEffect(() => {
    setSessionId(window.localStorage.getItem(SESSION_KEY));
  }, []);

  const refresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: KEY });
    await queryClient.refetchQueries({ queryKey: KEY });
  }, [queryClient]);

  const ops = useMemo<Ops>(() => {
    const uid = sessionId;
    const need = (): string => {
      if (!uid) throw new Error("Você precisa escolher um perfil primeiro.");
      return uid;
    };
    const notice = async (text: string) => {
      const { error } = await supabase.from("notices").insert({ participant_id: need(), message: text });
      fail(error);
    };

    return {
      enter: async (role, name) => {
        const clean = name.trim();
        if (!clean) throw new Error("Digite um nome para continuar.");
        const found = await supabase.from("participants").select("id").eq("name", clean).limit(1).maybeSingle();
        fail(found.error);
        let id = (found.data as { id: string } | null)?.id;
        if (!id) {
          const created = await supabase.from("participants").insert({ name: clean }).select("id").single();
          fail(created.error);
          id = (created.data as { id: string }).id;
        }
        const up = await supabase
          .from("participant_roles")
          .upsert({ participant_id: id, role }, { onConflict: "participant_id,role" });
        fail(up.error);
        await refresh();
        window.localStorage.setItem(SESSION_KEY, id);
        setSessionId(id);
      },

      logout: () => {
        window.localStorage.removeItem(SESSION_KEY);
        setSessionId(null);
      },

      retry: () => {
        void queryClient.invalidateQueries({ queryKey: KEY });
      },

      createDemand: async (input) => {
        const { data, error } = await supabase
          .from("demands")
          .insert({
            owner_id: need(),
            material: input.material,
            kg: input.kg,
            min_quality: input.minQuality,
            location: input.location,
            created_on: todayIso(),
          })
          .select("id")
          .single();
        fail(error);
        const id = (data as { id: string }).id;
        await notice(`Demanda de ${input.kg} kg de ${input.material} cadastrada.`);
        await refresh();
        return id;
      },

      deleteDemand: async (id) => {
        fail((await supabase.from("demands").delete().eq("id", id)).error);
        await refresh();
      },

      createLot: async (input) => {
        fail(
          (
            await supabase.from("lots").insert({
              owner_id: need(),
              material: input.material,
              kg: input.kg,
              quality: input.quality,
              km: input.km,
              location: input.location,
              available_on: input.availableOn,
              price: input.price,
              transport: input.transport,
            })
          ).error,
        );
        await notice(`Lote de ${input.kg} kg de ${input.material} publicado.`);
        await refresh();
      },

      updateLot: async (id, input) => {
        fail(
          (
            await supabase
              .from("lots")
              .update({
                material: input.material,
                kg: input.kg,
                quality: input.quality,
                km: input.km,
                location: input.location,
                available_on: input.availableOn,
                price: input.price,
                transport: input.transport,
              })
              .eq("id", id)
          ).error,
        );
        await refresh();
      },

      deleteLot: async (id) => {
        fail((await supabase.from("lots").delete().eq("id", id)).error);
        await refresh();
      },

      startDeal: async (demandId, items) => {
        const { error } = await supabase.rpc("start_deal", { p_demand_id: demandId, p_items: items });
        fail(error);
        await refresh();
      },

      advanceDeal: async (dealId) => {
        const { error } = await supabase.rpc("advance_deal", { p_deal_id: dealId });
        fail(error);
        await refresh();
      },

      markNoticesRead: async () => {
        const id = need();
        fail(
          (
            await supabase
              .from("notices")
              .update({ is_read: true })
              .or(`participant_id.is.null,participant_id.eq.${id}`)
          ).error,
        );
        await refresh();
      },

      clearNotices: async () => {
        fail((await supabase.from("notices").delete().eq("participant_id", need())).error);
        await refresh();
      },

      renameMe: async (name) => {
        const clean = name.trim();
        if (!clean) throw new Error("Digite um nome para continuar.");
        fail((await supabase.from("participants").update({ name: clean }).eq("id", need())).error);
        await refresh();
      },

      resetMyData: async () => {
        const { error } = await supabase.rpc("reset_my_data", { p_participant: need() });
        fail(error);
        await refresh();
      },
    };
  }, [sessionId, refresh, queryClient]);

  const state = buildState(query.data ?? EMPTY, sessionId);

  return { state, ops, isLoading: query.isPending, error: query.error, retry: ops.retry };
}
