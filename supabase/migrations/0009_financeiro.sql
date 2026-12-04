-- ======================================================================
-- FINANCEIRO
-- Lançamentos de receita e despesa, categorias e contatos (clientes/
-- fornecedores). Base da aba Financeiro: visão geral, a receber, a pagar.
-- ======================================================================

create table if not exists fin_categorias (
  id        uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  nome      text not null,
  tipo      text not null default 'despesa',   -- receita | despesa
  grupo     text,                              -- fixa | variavel (só despesa)
  cor       text not null default '#8a8a8a',
  ordem     int not null default 0,
  criado_em timestamptz not null default now()
);
create index if not exists fin_categorias_tenant_idx on fin_categorias (tenant_id);
create unique index if not exists fin_categorias_unica
  on fin_categorias (tenant_id, tipo, lower(nome));

create table if not exists fin_contatos (
  id        uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  nome      text not null,
  tipo      text not null default 'cliente',   -- cliente | fornecedor
  criado_em timestamptz not null default now()
);
create index if not exists fin_contatos_tenant_idx on fin_contatos (tenant_id);
create unique index if not exists fin_contatos_unico
  on fin_contatos (tenant_id, tipo, lower(nome));

create table if not exists fin_lancamentos (
  id             uuid primary key default gen_random_uuid(),
  tenant_id      uuid not null references tenants(id) on delete cascade,
  tipo           text not null,                 -- receita | despesa
  descricao      text not null,
  valor_centavos bigint not null,
  vencimento     date not null,
  competencia    date not null,                 -- mês a que o lançamento pertence
  pago           boolean not null default false,
  pago_em        date,
  categoria_id   uuid references fin_categorias(id) on delete set null,
  contato_id     uuid references fin_contatos(id) on delete set null,
  recorrente     boolean not null default false,
  observacao     text,
  criado_em      timestamptz not null default now()
);
create index if not exists fin_lanc_tenant_idx  on fin_lancamentos (tenant_id);
create index if not exists fin_lanc_comp_idx     on fin_lancamentos (tenant_id, competencia);
create index if not exists fin_lanc_venc_idx     on fin_lancamentos (tenant_id, vencimento);

-- ---------- RLS ----------
alter table fin_categorias  enable row level security;
alter table fin_contatos    enable row level security;
alter table fin_lancamentos enable row level security;

do $$
declare t text;
begin
  foreach t in array array['fin_categorias','fin_contatos','fin_lancamentos'] loop
    execute format('drop policy if exists tenant_isolation on %I', t);
    execute format(
      'create policy tenant_isolation on %I using (tenant_id in (select current_tenant_ids())) with check (tenant_id in (select current_tenant_ids()))', t);
  end loop;
end $$;

-- ---------- Categorias padrão ----------
create or replace function seed_fin_categorias(p_tenant uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into fin_categorias (tenant_id, nome, tipo, grupo, cor, ordem)
  select p_tenant, x.nome, x.tipo, x.grupo, x.cor, x.ordem
  from (values
    ('Ensaios',      'receita', null,       '#2f6a4f', 1),
    ('Casamentos',   'receita', null,       '#a0694a', 2),
    ('Eventos',      'receita', null,       '#3b6ea5', 3),
    ('Venda de fotos','receita',null,       '#7a5d9e', 4),
    ('Pessoal',      'despesa', 'fixa',     '#7a5d9e', 1),
    ('Software',     'despesa', 'fixa',     '#c58a3a', 2),
    ('Aluguel',      'despesa', 'fixa',     '#3b6ea5', 3),
    ('Equipamentos', 'despesa', 'fixa',     '#5a8f7b', 4),
    ('Freelancers',  'despesa', 'variavel', '#3b6ea5', 5),
    ('Impostos',     'despesa', 'variavel', '#9a938a', 6),
    ('Marketing',    'despesa', 'variavel', '#a0694a', 7),
    ('Deslocamento', 'despesa', 'variavel', '#c58a3a', 8)
  ) as x(nome, tipo, grupo, cor, ordem)
  on conflict (tenant_id, tipo, lower(nome)) do nothing;
end $$;

-- Semeia para estúdios que já existem.
do $$
declare r record;
begin
  for r in select id from tenants loop
    perform seed_fin_categorias(r.id);
  end loop;
end $$;

-- Semeia para estúdios novos.
create or replace function fin_novo_tenant()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform seed_fin_categorias(new.id);
  return new;
end $$;

drop trigger if exists fin_seed_categorias on tenants;
create trigger fin_seed_categorias after insert on tenants
  for each row execute function fin_novo_tenant();
