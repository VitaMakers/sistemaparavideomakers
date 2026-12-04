-- ======================================================================
-- PIPELINE DE VENDAS
-- Negócios em andamento, por etapa. Quando um negócio é fechado e ganho,
-- vira uma receita em fin_lancamentos (lancamento_id guarda o vínculo).
-- ======================================================================

create table if not exists fin_negocios (
  id              uuid primary key default gen_random_uuid(),
  tenant_id       uuid not null references tenants(id) on delete cascade,
  titulo          text not null,
  contato_id      uuid references fin_contatos(id) on delete set null,
  categoria_id    uuid references fin_categorias(id) on delete set null,
  valor_centavos  bigint not null default 0,
  etapa           text not null default 'contato',  -- contato | proposta | negociacao | ganho | perdido
  probabilidade   int not null default 20 check (probabilidade between 0 and 100),
  previsao        date,                             -- quando deve fechar / vencer
  proxima_acao    text,
  proxima_acao_em date,
  observacao      text,
  lancamento_id   uuid references fin_lancamentos(id) on delete set null,
  fechado_em      date,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);
create index if not exists fin_negocios_tenant_idx on fin_negocios (tenant_id, etapa);

alter table fin_negocios enable row level security;
drop policy if exists tenant_isolation on fin_negocios;
create policy tenant_isolation on fin_negocios
  using (tenant_id in (select current_tenant_ids()))
  with check (tenant_id in (select current_tenant_ids()));
