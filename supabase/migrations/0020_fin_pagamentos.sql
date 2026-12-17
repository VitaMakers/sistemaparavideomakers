-- ======================================================================
-- FINANCEIRO · PAGAMENTOS PARCIAIS
-- Permite registrar vários pagamentos (parciais) de um mesmo lançamento,
-- para acompanhar quanto o cliente já pagou e quanto falta.
-- Mudança aditiva: não altera os dados existentes.
-- ======================================================================

-- Cada pagamento recebido (ou pago) de um lançamento.
create table if not exists fin_pagamentos (
  id             uuid primary key default gen_random_uuid(),
  tenant_id      uuid not null references tenants(id) on delete cascade,
  lancamento_id  uuid not null references fin_lancamentos(id) on delete cascade,
  valor_centavos bigint not null check (valor_centavos > 0),
  data           date not null default current_date,
  forma          text,                 -- pix | dinheiro | cartao | transferencia | boleto | outro
  observacao     text,
  criado_em      timestamptz not null default now()
);
create index if not exists fin_pag_tenant_idx on fin_pagamentos (tenant_id);
create index if not exists fin_pag_lanc_idx   on fin_pagamentos (lancamento_id);

-- Quanto já foi recebido/pago do lançamento (soma dos pagamentos).
alter table fin_lancamentos add column if not exists recebido_centavos bigint not null default 0;

-- Recalcula recebido_centavos + pago/pago_em a partir dos pagamentos do lançamento.
create or replace function fin_recalc_recebido(p_lanc uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_total  bigint;
  v_ultima date;
  v_valor  bigint;
  v_quitado boolean;
begin
  select coalesce(sum(valor_centavos), 0), max(data)
    into v_total, v_ultima
    from fin_pagamentos where lancamento_id = p_lanc;
  select valor_centavos into v_valor from fin_lancamentos where id = p_lanc;
  v_quitado := (v_valor is not null and v_total >= v_valor);
  update fin_lancamentos
     set recebido_centavos = v_total,
         pago    = v_quitado,
         pago_em = case when v_quitado then coalesce(v_ultima, current_date) else null end
   where id = p_lanc;
end $$;

create or replace function fin_pagamento_trg()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    perform fin_recalc_recebido(old.lancamento_id);
    return old;
  end if;
  perform fin_recalc_recebido(new.lancamento_id);
  if tg_op = 'UPDATE' and new.lancamento_id <> old.lancamento_id then
    perform fin_recalc_recebido(old.lancamento_id);
  end if;
  return new;
end $$;

drop trigger if exists fin_pagamento_aiud on fin_pagamentos;
create trigger fin_pagamento_aiud after insert or update or delete on fin_pagamentos
  for each row execute function fin_pagamento_trg();

-- ---------- RLS ----------
alter table fin_pagamentos enable row level security;
drop policy if exists tenant_isolation on fin_pagamentos;
create policy tenant_isolation on fin_pagamentos
  using (tenant_id in (select current_tenant_ids()))
  with check (tenant_id in (select current_tenant_ids()));

-- ---------- Backfill ----------
-- Lançamentos já marcados como pagos passam a contar como recebidos integralmente.
update fin_lancamentos
   set recebido_centavos = valor_centavos
 where pago and recebido_centavos = 0;
