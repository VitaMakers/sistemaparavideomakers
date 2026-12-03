-- =============================================================
-- Plataforma de entrega de mídia para criadores (clone Wfolio)
-- Migração inicial: multi-tenant, galerias, loja e site builder.
-- Postgres / Supabase. Isolamento por tenant via RLS.
-- =============================================================

create extension if not exists "pgcrypto";

-- -------------------------------------------------------------
-- ENUMS
-- -------------------------------------------------------------
create type project_kind as enum ('foto', 'video', 'story');      -- story = vertical 9:16
create type asset_kind   as enum ('image', 'video');
create type asset_status as enum ('uploading', 'processing', 'ready', 'failed');
create type order_status  as enum ('pendente', 'pago', 'cancelado', 'reembolsado');
create type plan_tier     as enum ('gratis', 'essencial', 'pro', 'studio');
create type member_role   as enum ('owner', 'admin', 'editor');

-- -------------------------------------------------------------
-- TENANTS (o criador / estúdio que assina a plataforma)
-- -------------------------------------------------------------
create table tenants (
  id            uuid primary key default gen_random_uuid(),
  nome          text not null,
  slug          text unique not null,                 -- subdomínio / endereço público
  dominio       text,                                 -- domínio próprio opcional
  plano         plan_tier not null default 'gratis',
  storage_usado_bytes bigint not null default 0,      -- cache do uso para cobrança/cota
  criado_em     timestamptz not null default now()
);

-- Perfil do usuário (espelha auth.users do Supabase)
create table profiles (
  id        uuid primary key references auth.users(id) on delete cascade,
  nome      text,
  avatar_url text,
  criado_em timestamptz not null default now()
);

-- Vínculo usuário <-> tenant (um usuário pode gerir vários estúdios)
create table tenant_members (
  tenant_id uuid not null references tenants(id) on delete cascade,
  user_id   uuid not null references profiles(id) on delete cascade,
  papel     member_role not null default 'owner',
  primary key (tenant_id, user_id)
);

-- -------------------------------------------------------------
-- PROJETOS (ensaio / evento) e ASSETS (as mídias)
-- -------------------------------------------------------------
create table projects (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references tenants(id) on delete cascade,
  titulo      text not null,
  tipo        project_kind not null default 'foto',
  cliente_nome text,
  capa_asset_id uuid,                                 -- FK resolvida depois (capa da galeria)
  arquivado   boolean not null default false,
  criado_em   timestamptz not null default now()
);
create index on projects (tenant_id);

create table assets (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references projects(id) on delete cascade,
  tenant_id   uuid not null references tenants(id) on delete cascade,
  tipo        asset_kind not null,
  status      asset_status not null default 'uploading',
  nome_arquivo text not null,
  -- chaves no object storage (R2/B2). Original é privado; derivados servem preview.
  chave_original text not null,
  chave_preview  text,                                -- versão com marca d'água / web
  chave_thumb    text,
  largura     int,
  altura      int,
  duracao_seg numeric,                                -- vídeos
  tamanho_bytes bigint not null default 0,
  ordem       int not null default 0,
  criado_em   timestamptz not null default now()
);
create index on assets (project_id);
create index on assets (tenant_id);

alter table projects
  add constraint projects_capa_fk
  foreign key (capa_asset_id) references assets(id) on delete set null;

-- -------------------------------------------------------------
-- GALERIAS (a entrega pública por link)
-- -------------------------------------------------------------
create table galleries (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references projects(id) on delete cascade,
  tenant_id     uuid not null references tenants(id) on delete cascade,
  slug          text not null,                        -- parte pública da URL
  senha_hash    text,                                 -- opcional (galeria protegida)
  download_liberado boolean not null default true,
  marca_dagua   boolean not null default true,
  expira_em     timestamptz,                          -- link com validade
  publicada     boolean not null default false,
  criado_em     timestamptz not null default now(),
  unique (tenant_id, slug)
);
create index on galleries (project_id);

-- -------------------------------------------------------------
-- INTERAÇÕES DO CLIENTE FINAL (sem login — identificado por e-mail)
-- -------------------------------------------------------------
create table gallery_clients (
  id          uuid primary key default gen_random_uuid(),
  gallery_id  uuid not null references galleries(id) on delete cascade,
  email       text,
  nome        text,
  criado_em   timestamptz not null default now()
);

create table selections (                              -- favoritos / seleção do cliente
  id          uuid primary key default gen_random_uuid(),
  gallery_id  uuid not null references galleries(id) on delete cascade,
  asset_id    uuid not null references assets(id) on delete cascade,
  client_id   uuid references gallery_clients(id) on delete set null,
  comentario  text,
  criado_em   timestamptz not null default now()
);
create index on selections (gallery_id);

create table reviews (                                 -- avaliação do cliente
  id          uuid primary key default gen_random_uuid(),
  gallery_id  uuid not null references galleries(id) on delete cascade,
  tenant_id   uuid not null references tenants(id) on delete cascade,
  nota        int not null check (nota between 1 and 5),
  texto       text,
  criado_em   timestamptz not null default now()
);

-- -------------------------------------------------------------
-- LOJA / VENDAS (fotos digitais, serviços, produtos)
-- -------------------------------------------------------------
create table products (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references tenants(id) on delete cascade,
  nome        text not null,
  descricao   text,
  preco_centavos int not null,                         -- em centavos de BRL
  tipo        text not null default 'foto_digital',    -- foto_digital | servico | impresso
  ativo       boolean not null default true,
  criado_em   timestamptz not null default now()
);

create table orders (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references tenants(id) on delete cascade,
  gallery_id    uuid references galleries(id) on delete set null,
  cliente_email text,
  status        order_status not null default 'pendente',
  total_centavos int not null default 0,
  metodo_pagamento text,                               -- pix | boleto | cartao
  provedor_ref  text,                                  -- id da transação (Mercado Pago)
  criado_em     timestamptz not null default now()
);
create index on orders (tenant_id);

create table order_items (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references orders(id) on delete cascade,
  asset_id    uuid references assets(id) on delete set null,
  product_id  uuid references products(id) on delete set null,
  descricao   text not null,
  preco_centavos int not null,
  quantidade  int not null default 1
);

-- Link de download liberado após pagamento (sem marca d'água, com validade)
create table download_grants (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references orders(id) on delete cascade,
  asset_id    uuid not null references assets(id) on delete cascade,
  token       text unique not null default encode(gen_random_bytes(24), 'hex'),
  expira_em   timestamptz not null default (now() + interval '30 days'),
  criado_em   timestamptz not null default now()
);

-- -------------------------------------------------------------
-- SITE BUILDER (portfólio do criador)
-- -------------------------------------------------------------
create table site_pages (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references tenants(id) on delete cascade,
  slug        text not null default 'home',
  titulo      text,
  blocos      jsonb not null default '[]',             -- blocos do construtor visual
  publicada   boolean not null default false,
  criado_em   timestamptz not null default now(),
  unique (tenant_id, slug)
);

-- =============================================================
-- RLS — cada tenant só enxerga os próprios dados
-- =============================================================
alter table tenants        enable row level security;
alter table tenant_members enable row level security;
alter table projects       enable row level security;
alter table assets         enable row level security;
alter table galleries      enable row level security;
alter table selections     enable row level security;
alter table reviews        enable row level security;
alter table products       enable row level security;
alter table orders         enable row level security;
alter table order_items    enable row level security;
alter table site_pages     enable row level security;

-- Helper: tenants aos quais o usuário autenticado pertence
create or replace function current_tenant_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select tenant_id from tenant_members where user_id = auth.uid();
$$;

-- Política padrão: membro do tenant tem acesso total aos dados daquele tenant
create policy tenant_isolation on projects
  using (tenant_id in (select current_tenant_ids()))
  with check (tenant_id in (select current_tenant_ids()));
create policy tenant_isolation on assets
  using (tenant_id in (select current_tenant_ids()))
  with check (tenant_id in (select current_tenant_ids()));
create policy tenant_isolation on galleries
  using (tenant_id in (select current_tenant_ids()))
  with check (tenant_id in (select current_tenant_ids()));
create policy tenant_isolation on reviews
  using (tenant_id in (select current_tenant_ids()))
  with check (tenant_id in (select current_tenant_ids()));
create policy tenant_isolation on products
  using (tenant_id in (select current_tenant_ids()))
  with check (tenant_id in (select current_tenant_ids()));
create policy tenant_isolation on orders
  using (tenant_id in (select current_tenant_ids()))
  with check (tenant_id in (select current_tenant_ids()));
create policy tenant_isolation on site_pages
  using (tenant_id in (select current_tenant_ids()))
  with check (tenant_id in (select current_tenant_ids()));

create policy member_reads on tenants
  for select using (id in (select current_tenant_ids()));
create policy member_self on tenant_members
  for select using (user_id = auth.uid());

-- NOTA: o acesso público à galeria (cliente final, sem login) NÃO passa por estas
-- políticas — é servido pela API do app com a service_role, validando senha/expiração.
