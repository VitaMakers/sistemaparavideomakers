-- ======================================================================
-- FINANCEIRO · PARCELAS
-- Permite dividir um lançamento em N parcelas mensais. Cada parcela vira
-- um lançamento próprio (com seu vencimento), ligadas por um grupo_id.
-- Assim o mês certo mostra só a parcela daquele mês e cada parcela pode
-- receber pagamento parcial (0020) de forma independente.
-- Mudança aditiva: não altera os dados existentes.
-- ======================================================================

-- Identifica as parcelas de uma mesma venda/compra (todas com o mesmo valor).
alter table fin_lancamentos add column if not exists parcela_grupo uuid;
-- Posição da parcela (1, 2, 3…) e total de parcelas do grupo.
alter table fin_lancamentos add column if not exists parcela_num int;
alter table fin_lancamentos add column if not exists parcela_total int;

create index if not exists fin_lanc_parcela_grupo_idx
  on fin_lancamentos (parcela_grupo) where parcela_grupo is not null;
