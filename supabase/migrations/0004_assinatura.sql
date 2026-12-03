-- =============================================================
-- Assinatura e teste de 7 dias (sem plano grátis)
-- Todo tenant nasce num plano pago em "trial" por 7 dias.
-- Depois do teste, sem pagamento -> "vencida" (paywall no app).
-- =============================================================

-- Novo plano padrão: essencial (não mais grátis).
alter table public.tenants
  alter column plano set default 'essencial'::plan_tier;

-- Situação da assinatura.
-- trial    = em teste de 7 dias (acesso liberado)
-- ativa    = pagando (acesso liberado)
-- vencida  = teste acabou sem pagar (paywall)
-- cancelada= cancelou (paywall)
alter table public.tenants
  add column if not exists assinatura_status text not null default 'trial'
    check (assinatura_status in ('trial', 'ativa', 'vencida', 'cancelada'));

-- Fim do teste de 7 dias (preenchido no cadastro).
alter table public.tenants
  add column if not exists trial_termina_em timestamptz not null default (now() + interval '7 days');

-- Quando a assinatura paga começou / vence (para controle futuro do pagamento).
alter table public.tenants
  add column if not exists assinatura_desde timestamptz;
alter table public.tenants
  add column if not exists assinatura_vence_em timestamptz;
