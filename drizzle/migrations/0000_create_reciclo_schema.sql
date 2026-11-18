-- ============================================================
-- Reciclo: schema + dados sintéticos
-- ============================================================

-- ---------- Papéis ----------
create type public.app_role as enum ('industria', 'cooperativa', 'catador');

-- ---------- Tabelas ----------
create table public.participants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.participant_roles (
  participant_id uuid not null references public.participants(id) on delete cascade,
  role public.app_role not null,
  primary key (participant_id, role)
);

create table public.lots (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.participants(id) on delete cascade,
  material text not null,
  kg integer not null check (kg > 0),
  quality integer not null check (quality >= 0 and quality <= 100),
  km integer not null check (km >= 0),
  location text not null,
  available_on date not null,
  price numeric(10,2) not null check (price >= 0),
  transport boolean not null default true,
  status text not null default 'disponivel' check (status in ('disponivel', 'reservado', 'vendido')),
  created_at timestamptz not null default now()
);

create table public.demands (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.participants(id) on delete cascade,
  material text not null,
  kg integer not null check (kg > 0),
  min_quality integer not null check (min_quality >= 0 and min_quality <= 100),
  location text not null,
  created_on date not null default current_date,
  status text not null default 'ativa' check (status in ('ativa', 'negociando', 'concluida')),
  created_at timestamptz not null default now()
);

create table public.deals (
  id uuid primary key default gen_random_uuid(),
  demand_id uuid not null references public.demands(id) on delete cascade,
  industry_id uuid not null references public.participants(id) on delete cascade,
  material text not null,
  stage integer not null default 0 check (stage >= 0 and stage <= 4),
  created_on date not null default current_date,
  created_at timestamptz not null default now()
);

create table public.deal_lots (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.deals(id) on delete cascade,
  lot_id uuid not null references public.lots(id) on delete cascade,
  kg integer not null check (kg > 0),
  km integer not null check (km >= 0),
  price numeric(10,2) not null check (price >= 0)
);

create table public.notices (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid references public.participants(id) on delete cascade,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- Privilégios (obrigatórios: o PostgREST não concede por padrão) ----------
grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on public.participants to anon, authenticated;
grant all on public.participants to service_role;

grant select, insert, update, delete on public.participant_roles to anon, authenticated;
grant all on public.participant_roles to service_role;

grant select, insert, update, delete on public.lots to anon, authenticated;
grant all on public.lots to service_role;

grant select, insert, update, delete on public.demands to anon, authenticated;
grant all on public.demands to service_role;

grant select, insert, update, delete on public.deals to anon, authenticated;
grant all on public.deals to service_role;

grant select, insert, update, delete on public.deal_lots to anon, authenticated;
grant all on public.deal_lots to service_role;

grant select, insert, update, delete on public.notices to anon, authenticated;
grant all on public.notices to service_role;

-- ---------- RLS ----------
alter table public.participants enable row level security;
alter table public.participant_roles enable row level security;
alter table public.lots enable row level security;
alter table public.demands enable row level security;
alter table public.deals enable row level security;
alter table public.deal_lots enable row level security;
alter table public.notices enable row level security;

create policy "participantes são públicos" on public.participants
  for all to anon, authenticated using (true) with check (true);

create policy "papéis são públicos" on public.participant_roles
  for all to anon, authenticated using (true) with check (true);

create policy "lotes são públicos" on public.lots
  for all to anon, authenticated using (true) with check (true);

create policy "demandas são públicas" on public.demands
  for all to anon, authenticated using (true) with check (true);

create policy "negociações são públicas" on public.deals
  for all to anon, authenticated using (true) with check (true);

create policy "lotes da negociação são públicos" on public.deal_lots
  for all to anon, authenticated using (true) with check (true);

create policy "avisos são públicos" on public.notices
  for all to anon, authenticated using (true) with check (true);

-- ---------- Ações ----------
create or replace function public.start_deal(p_demand_id uuid, p_items jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_demand public.demands;
  v_deal uuid;
  v_item jsonb;
  v_lot public.lots;
begin
  select * into v_demand from public.demands where id = p_demand_id and status = 'ativa';
  if not found then
    raise exception 'Demanda não encontrada ou já não está ativa.';
  end if;

  insert into public.deals (demand_id, industry_id, material, stage)
  values (v_demand.id, v_demand.owner_id, v_demand.material, 0)
  returning id into v_deal;

  for v_item in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    select * into v_lot from public.lots
      where id = (v_item ->> 'lot_id')::uuid and status = 'disponivel';
    if not found then
      raise exception 'Um dos lotes selecionados não está mais disponível.';
    end if;
    insert into public.deal_lots (deal_id, lot_id, kg, km, price)
    values (v_deal, v_lot.id, (v_item ->> 'kg')::int, v_lot.km, v_lot.price);
    update public.lots set status = 'reservado' where id = v_lot.id;
  end loop;

  update public.demands set status = 'negociando' where id = v_demand.id;

  insert into public.notices (participant_id, message)
  values (v_demand.owner_id,
          'Negociação de ' || v_demand.material || ' iniciada com ' ||
          (select count(*) from public.deal_lots where deal_id = v_deal) || ' fornecedor(es).');

  return v_deal;
end;
$$;

create or replace function public.advance_deal(p_deal_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deal public.deals;
  v_stage integer;
begin
  select * into v_deal from public.deals where id = p_deal_id;
  if not found then
    raise exception 'Negociação não encontrada.';
  end if;
  if v_deal.stage >= 4 then
    return v_deal.stage;
  end if;

  v_stage := v_deal.stage + 1;
  update public.deals set stage = v_stage where id = p_deal_id;

  if v_stage = 4 then
    update public.lots set status = 'vendido'
      where id in (select lot_id from public.deal_lots where deal_id = p_deal_id);
    update public.demands set status = 'concluida' where id = v_deal.demand_id;
    insert into public.notices (participant_id, message)
    values (v_deal.industry_id, 'Lote de ' || v_deal.material || ' reciclado. Negociação concluída.');
  else
    insert into public.notices (participant_id, message)
    values (v_deal.industry_id, 'Lote de ' || v_deal.material || ' avançou de etapa.');
  end if;

  return v_stage;
end;
$$;

create or replace function public.reset_my_data(p_participant uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.deals
    where industry_id = p_participant
       or id in (
         select dl.deal_id from public.deal_lots dl
           join public.lots l on l.id = dl.lot_id
          where l.owner_id = p_participant
       );
  delete from public.demands where owner_id = p_participant;
  delete from public.lots where owner_id = p_participant;
  delete from public.notices where participant_id = p_participant;
end;
$$;

revoke execute on function public.start_deal(uuid, jsonb) from public;
revoke execute on function public.advance_deal(uuid) from public;
revoke execute on function public.reset_my_data(uuid) from public;

grant execute on function public.start_deal(uuid, jsonb) to anon, authenticated, service_role;
grant execute on function public.advance_deal(uuid) to anon, authenticated, service_role;
grant execute on function public.reset_my_data(uuid) to anon, authenticated, service_role;

-- ---------- Dados sintéticos ----------
insert into public.participants (id, name) values
  ('00000000-0000-0000-0000-000000000001', 'Wise Plásticos'),
  ('00000000-0000-0000-0000-000000000002', 'Cooperativa A'),
  ('00000000-0000-0000-0000-000000000003', 'Cooperativa B'),
  ('00000000-0000-0000-0000-000000000004', 'Cooperativa C'),
  ('00000000-0000-0000-0000-000000000005', 'José (catador)'),
  ('00000000-0000-0000-0000-000000000006', 'Cooperativa Rio Capibaribe'),
  ('00000000-0000-0000-0000-000000000007', 'PETREC Reciclagem'),
  ('00000000-0000-0000-0000-000000000008', 'Cooperativa Novo Ciclo'),
  ('00000000-0000-0000-0000-000000000009', 'Maria (catadora)'),
  ('00000000-0000-0000-0000-000000000010', 'Ana (catadora)'),
  ('00000000-0000-0000-0000-000000000011', 'Cooperativa Recife Central'),
  ('00000000-0000-0000-0000-000000000012', 'Recicladora Atlântica');

insert into public.participant_roles (participant_id, role) values
  ('00000000-0000-0000-0000-000000000001', 'industria'),
  ('00000000-0000-0000-0000-000000000002', 'cooperativa'),
  ('00000000-0000-0000-0000-000000000003', 'cooperativa'),
  ('00000000-0000-0000-0000-000000000004', 'cooperativa'),
  ('00000000-0000-0000-0000-000000000005', 'catador'),
  ('00000000-0000-0000-0000-000000000006', 'cooperativa'),
  ('00000000-0000-0000-0000-000000000007', 'industria'),
  ('00000000-0000-0000-0000-000000000008', 'cooperativa'),
  ('00000000-0000-0000-0000-000000000009', 'catador'),
  ('00000000-0000-0000-0000-000000000010', 'catador'),
  ('00000000-0000-0000-0000-000000000011', 'cooperativa'),
  ('00000000-0000-0000-0000-000000000012', 'industria');

insert into public.lots (id, owner_id, material, kg, quality, km, location, available_on, price, transport, status) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000002', 'PET',      800, 85,  6, 'Campo Grande',          '2026-11-20', 2.10, true,  'disponivel'),
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000003', 'PET',      700, 90, 12, 'Boa Viagem',            '2026-11-21', 2.20, true,  'disponivel'),
  ('00000000-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-000000000004', 'PET',      500, 88, 18, 'Afogados',              '2026-11-22', 2.00, false, 'disponivel'),
  ('00000000-0000-0000-0000-0000000000a4', '00000000-0000-0000-0000-000000000008', 'PET',      450, 86,  9, 'Santo Amaro',           '2026-11-19', 2.05, true,  'disponivel'),
  ('00000000-0000-0000-0000-0000000000a5', '00000000-0000-0000-0000-000000000006', 'PET',      600, 92, 25, 'Ipojuca',               '2026-11-24', 2.30, true,  'reservado'),
  ('00000000-0000-0000-0000-0000000000a6', '00000000-0000-0000-0000-000000000009', 'PET',      300, 88,  4, 'São Lourenço da Mata',  '2026-11-18', 2.00, false, 'reservado'),
  ('00000000-0000-0000-0000-0000000000a7', '00000000-0000-0000-0000-000000000002', 'Papelão', 1200, 92,  6, 'Campo Grande',          '2026-11-20', 0.80, true,  'reservado'),
  ('00000000-0000-0000-0000-0000000000a8', '00000000-0000-0000-0000-000000000004', 'Papelão',  400, 88, 18, 'Afogados',              '2026-11-23', 0.75, false, 'reservado'),
  ('00000000-0000-0000-0000-0000000000a9', '00000000-0000-0000-0000-000000000011', 'Papelão',  900, 90, 11, 'Recife Central',        '2026-11-25', 0.85, true,  'disponivel'),
  ('00000000-0000-0000-0000-0000000000aa', '00000000-0000-0000-0000-000000000005', 'PEAD',     600, 88,  9, 'Casa Amarela',          '2026-11-19', 1.90, true,  'disponivel'),
  ('00000000-0000-0000-0000-0000000000ab', '00000000-0000-0000-0000-000000000002', 'PEAD',     500, 90, 14, 'Campo Grande',          '2026-11-22', 2.00, true,  'disponivel'),
  ('00000000-0000-0000-0000-0000000000ac', '00000000-0000-0000-0000-000000000003', 'PP',       400, 70, 12, 'Boa Viagem',            '2026-11-23', 1.50, false, 'disponivel'),
  ('00000000-0000-0000-0000-0000000000ad', '00000000-0000-0000-0000-000000000008', 'PP',       500, 75,  9, 'Santo Amaro',           '2026-11-26', 1.60, true,  'disponivel'),
  ('00000000-0000-0000-0000-0000000000ae', '00000000-0000-0000-0000-000000000010', 'PE',       350, 80,  7, 'Areias',                '2026-11-21', 1.70, true,  'disponivel'),
  ('00000000-0000-0000-0000-0000000000af', '00000000-0000-0000-0000-000000000011', 'Alumínio', 250, 95, 11, 'Recife Central',        '2026-11-20', 8.50, true,  'disponivel'),
  ('00000000-0000-0000-0000-0000000000b0', '00000000-0000-0000-0000-000000000009', 'Vidro',    800, 90,  4, 'São Lourenço da Mata',  '2026-11-24', 0.45, false, 'disponivel'),
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-000000000006', 'Alumínio', 180, 92, 25, 'Ipojuca',               '2026-11-27', 8.20, true,  'disponivel');

insert into public.demands (id, owner_id, material, kg, min_quality, location, created_on, status) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-000000000001', 'PET',      2000, 80, 'Recife - PE',                   '2026-10-08', 'ativa'),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-000000000001', 'PEAD',      500, 85, 'Recife - PE',                   '2026-10-05', 'ativa'),
  ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-000000000007', 'PP',        800, 65, 'Jaboatão dos Guararapes - PE',  '2026-10-12', 'ativa'),
  ('00000000-0000-0000-0000-0000000000d4', '00000000-0000-0000-0000-000000000012', 'Alumínio',  300, 90, 'Olinda - PE',                   '2026-10-15', 'ativa'),
  ('00000000-0000-0000-0000-0000000000d5', '00000000-0000-0000-0000-000000000007', 'Papelão',  1500, 85, 'Jaboatão dos Guararapes - PE',  '2026-11-01', 'negociando'),
  ('00000000-0000-0000-0000-0000000000d6', '00000000-0000-0000-0000-000000000001', 'PET',       900, 85, 'Recife - PE',                   '2026-11-02', 'negociando');

insert into public.deals (id, demand_id, industry_id, material, stage, created_on) values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000d6', '00000000-0000-0000-0000-000000000001', 'PET',     2, '2026-11-02'),
  ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000d5', '00000000-0000-0000-0000-000000000007', 'Papelão', 0, '2026-11-01');

insert into public.deal_lots (deal_id, lot_id, kg, km, price) values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000a5', 600, 25, 2.30),
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000a6', 300,  4, 2.00),
  ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000a7', 1200,  6, 0.80),
  ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000a8', 300, 18, 0.75);

insert into public.notices (participant_id, message, is_read) values
  (null, 'Bem-vindo ao Reciclo! Cadastre uma demanda ou um lote para começar.', false),
  ('00000000-0000-0000-0000-000000000001', 'Negociação de PET em andamento com 2 fornecedores.', false),
  ('00000000-0000-0000-0000-000000000002', 'Seu lote de Papelão foi reservado pela PETREC Reciclagem.', false);