-- =============================================================
-- Leitura pública do site do fotógrafo (/[slug])
-- Views expõem só o necessário, sem abrir as tabelas por RLS.
-- As views rodam com o dono (bypass de RLS) e só revelam
-- campos públicos + fotos de galerias publicadas.
-- =============================================================

-- Dados públicos do estúdio (nunca plano/uso/etc).
create or replace view public.site_publico
  with (security_invoker = false) as
  select id, nome, slug, dominio
  from public.tenants;

grant select on public.site_publico to anon, authenticated;

-- Fotos que o estúdio tornou públicas (galerias publicadas).
create or replace view public.site_fotos
  with (security_invoker = false) as
  select a.id, a.tenant_id, a.chave_original, a.tipo, a.ordem, a.criado_em,
         a.largura, a.altura
  from public.assets a
  join public.galleries g
    on g.project_id = a.project_id
   and g.publicada = true;

grant select on public.site_fotos to anon, authenticated;
