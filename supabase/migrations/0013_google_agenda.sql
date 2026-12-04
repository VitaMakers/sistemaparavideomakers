-- Conexão com o Google Agenda: um registro por estúdio com os tokens OAuth.
-- Os eventos puxados do Google entram na tabela `eventos` com origem='google'.
create table if not exists google_contas (
  tenant_id     uuid primary key references tenants(id) on delete cascade,
  email         text,
  access_token  text,
  refresh_token text,
  token_expira  timestamptz,
  calendar_id   text not null default 'primary',
  ultima_sync   timestamptz,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

alter table google_contas enable row level security;
drop policy if exists tenant_isolation on google_contas;
create policy tenant_isolation on google_contas
  using (tenant_id in (select current_tenant_ids()))
  with check (tenant_id in (select current_tenant_ids()));

-- Eventos ganham origem e o id externo do Google (para evitar duplicatas).
alter table eventos add column if not exists origem   text not null default 'tona';  -- tona | google
alter table eventos add column if not exists google_id text;
create unique index if not exists eventos_google_unico on eventos (tenant_id, google_id);
