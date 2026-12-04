-- Etapas do pipeline editáveis por estúdio. fin_negocios.etapa guarda a
-- `chave` da etapa. "ganho" e "perdido" são fixas (só mudam de nome).
create table if not exists fin_etapas (
  id        uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  chave     text not null,
  nome      text not null,
  dica      text,
  prob      int not null default 20 check (prob between 0 and 100),
  ordem     int not null default 0,
  tipo      text not null default 'aberta',   -- aberta | ganho | perdido
  criado_em timestamptz not null default now(),
  unique (tenant_id, chave)
);

alter table fin_etapas enable row level security;
drop policy if exists tenant_isolation on fin_etapas;
create policy tenant_isolation on fin_etapas
  using (tenant_id in (select current_tenant_ids()))
  with check (tenant_id in (select current_tenant_ids()));

create or replace function seed_fin_etapas(p_tenant uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into fin_etapas (tenant_id, chave, nome, dica, prob, ordem, tipo) values
    (p_tenant, 'contato',    'Novo contato',    'Primeiro contato e entendimento do pedido', 20, 0, 'aberta'),
    (p_tenant, 'proposta',   'Proposta',        'Orçamento enviado ao cliente',              50, 1, 'aberta'),
    (p_tenant, 'negociacao', 'Negociação',      'Ajustando data, valor e contrato',          75, 2, 'aberta'),
    (p_tenant, 'ganho',      'Fechado e ganho', 'Já lançado em A Receber',                  100, 1000, 'ganho'),
    (p_tenant, 'perdido',    'Perdido',         'Não fechou',                                 0, 1001, 'perdido')
  on conflict (tenant_id, chave) do nothing;
end $$;

select seed_fin_etapas(id) from tenants;

create or replace function fin_seed_etapas_trg() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform seed_fin_etapas(new.id);
  return new;
end $$;
drop trigger if exists fin_seed_etapas on tenants;
create trigger fin_seed_etapas after insert on tenants
  for each row execute function fin_seed_etapas_trg();
