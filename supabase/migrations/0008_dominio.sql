-- =============================================================
-- 0008 — domínio próprio do estúdio (www.seuestudio.com.br)
-- O estúdio aponta o domínio dele para a plataforma; cada visita
-- a esse domínio é resolvida para o site do estúdio certo.
-- Só acrescenta. A coluna "dominio" já existe em tenants.
-- =============================================================

alter table tenants
  add column if not exists dominio_verificado boolean not null default false,
  add column if not exists dominio_em timestamptz;

-- Um domínio não pode pertencer a dois estúdios.
create unique index if not exists tenants_dominio_unico on tenants (lower(dominio)) where dominio is not null;

-- Descobre de quem é um domínio (usado pelo roteamento, sem login).
-- Devolve o endereço interno (slug) do estúdio dono daquele domínio.
create or replace function resolver_dominio(p_host text)
returns text language sql stable security definer set search_path = public as $$
  select slug from tenants
   where dominio is not null
     and lower(dominio) = lower(trim(p_host))
   limit 1;
$$;
grant execute on function resolver_dominio(text) to anon, authenticated;
