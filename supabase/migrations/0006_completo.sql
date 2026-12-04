-- =============================================================
-- 0006 — tudo o que faltava para o sistema funcionar de ponta a ponta:
-- galeria do cliente, site, loja com Pix, histórias, cartão,
-- avaliações, agenda, análises, mensagens e avisos.
--
-- Só ACRESCENTA (colunas, tabelas, funções). Nada é apagado.
-- O visitante sem login nunca lê tabelas direto: tudo passa pelas
-- funções "security definer" abaixo, que conferem publicação,
-- senha e validade antes de devolver qualquer coisa.
-- =============================================================

-- ---------- ESTÚDIO ----------
alter table tenants
  add column if not exists logo_chave text,
  add column if not exists capa_chave text,
  add column if not exists bio text,
  add column if not exists cidade text,
  add column if not exists email_contato text,
  add column if not exists whatsapp text,
  add column if not exists instagram text,
  add column if not exists facebook text,
  add column if not exists youtube text,
  add column if not exists tiktok text,
  add column if not exists pix_chave text,
  add column if not exists pix_nome text,
  add column if not exists pix_cidade text,
  add column if not exists tema text not null default 'claro',
  add column if not exists cor_destaque text,
  add column if not exists fonte text not null default 'moderna',
  add column if not exists seo_titulo text,
  add column if not exists seo_descricao text,
  add column if not exists termos text,
  add column if not exists privacidade text,
  add column if not exists avisos jsonb not null default '{}',
  add column if not exists cartao jsonb not null default '{}',
  add column if not exists integracoes jsonb not null default '{}';

-- ---------- PASTAS DENTRO DA GALERIA ----------
create table if not exists pastas (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  tenant_id  uuid not null references tenants(id) on delete cascade,
  nome       text not null,
  ordem      int not null default 0,
  criado_em  timestamptz not null default now()
);
create index if not exists pastas_project_idx on pastas (project_id);

alter table assets
  add column if not exists pasta_id uuid references pastas(id) on delete set null,
  add column if not exists excluido_em timestamptz;            -- lixeira

-- ---------- GALERIA ----------
alter table galleries
  add column if not exists tipo text not null default 'entrega',  -- entrega | selecao | venda
  add column if not exists mensagem text,
  add column if not exists limite_selecao int,
  add column if not exists preco_foto_centavos int,
  add column if not exists capa_asset_id uuid references assets(id) on delete set null,
  add column if not exists estilo jsonb not null default '{}',
  add column if not exists no_portfolio boolean not null default false,
  add column if not exists pedir_email boolean not null default false,
  add column if not exists avaliacoes_ativas boolean not null default true,
  add column if not exists visualizacoes int not null default 0;
create unique index if not exists galleries_slug_unico on galleries (slug);
create unique index if not exists galleries_project_unico on galleries (project_id);

alter table gallery_clients
  add column if not exists visitante text,
  add column if not exists whatsapp text,
  add column if not exists enviada_em timestamptz;
create unique index if not exists gallery_clients_visitante on gallery_clients (gallery_id, visitante);

alter table selections add column if not exists visitante text;
create unique index if not exists selections_unica on selections (gallery_id, asset_id, visitante);

alter table reviews
  add column if not exists nome text,
  add column if not exists aprovado boolean not null default false;
alter table reviews alter column gallery_id drop not null;

-- ---------- LOJA ----------
alter table products
  add column if not exists imagem_chave text,
  add column if not exists ordem int not null default 0;

alter table orders
  add column if not exists cliente_nome text,
  add column if not exists cliente_whatsapp text,
  add column if not exists observacao text,
  add column if not exists pago_em timestamptz,
  add column if not exists token text;
update orders set token = encode(extensions.gen_random_bytes(12), 'hex') where token is null;
alter table orders alter column token set default encode(extensions.gen_random_bytes(12), 'hex');
create unique index if not exists orders_token_unico on orders (token);

-- ---------- SITE ----------
alter table site_pages
  add column if not exists tipo text not null default 'pagina',   -- pagina | blog
  add column if not exists ordem int not null default 0,
  add column if not exists no_menu boolean not null default true,
  add column if not exists resumo text,
  add column if not exists capa_chave text,
  add column if not exists seo_descricao text,
  add column if not exists atualizado_em timestamptz not null default now();

-- ---------- HISTÓRIAS (sequência vertical de fotos e vídeos) ----------
create table if not exists historias (
  id         uuid primary key default gen_random_uuid(),
  tenant_id  uuid not null references tenants(id) on delete cascade,
  titulo     text not null,
  slug       text not null,
  capa_chave text,
  slides     jsonb not null default '[]',      -- [{chave, tipo, texto}]
  publicada  boolean not null default false,
  visualizacoes int not null default 0,
  criado_em  timestamptz not null default now(),
  unique (tenant_id, slug)
);

-- ---------- AGENDA ----------
create table if not exists eventos (
  id         uuid primary key default gen_random_uuid(),
  tenant_id  uuid not null references tenants(id) on delete cascade,
  titulo     text not null,
  cliente_nome text,
  cliente_whatsapp text,
  inicio     timestamptz not null,
  fim        timestamptz,
  local      text,
  notas      text,
  valor_centavos int,
  status     text not null default 'marcado',  -- marcado | feito | cancelado
  project_id uuid references projects(id) on delete set null,
  criado_em  timestamptz not null default now()
);
create index if not exists eventos_tenant_idx on eventos (tenant_id, inicio);

-- ---------- ANÁLISES (uma linha por visita) ----------
create table if not exists visitas (
  id        bigint generated always as identity primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  tipo      text not null,                     -- site | galeria | loja | cartao | historia
  ref       text,                              -- slug do que foi visto
  criado_em timestamptz not null default now()
);
create index if not exists visitas_tenant_idx on visitas (tenant_id, criado_em);

-- ---------- MENSAGENS (formulário de contato do site) ----------
create table if not exists mensagens (
  id        uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  nome      text not null,
  email     text,
  whatsapp  text,
  texto     text not null,
  lida      boolean not null default false,
  criado_em timestamptz not null default now()
);

-- ---------- AVISOS (o sininho do painel) ----------
create table if not exists atividades (
  id        uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  tipo      text not null,                     -- selecao | pedido | avaliacao | mensagem
  texto     text not null,
  link      text,
  lida      boolean not null default false,
  criado_em timestamptz not null default now()
);
create index if not exists atividades_tenant_idx on atividades (tenant_id, criado_em desc);

-- =============================================================
-- RLS das tabelas novas e das que estavam sem regra
-- =============================================================
alter table pastas          enable row level security;
alter table historias       enable row level security;
alter table eventos         enable row level security;
alter table visitas         enable row level security;
alter table mensagens       enable row level security;
alter table atividades      enable row level security;
alter table gallery_clients enable row level security;
alter table download_grants enable row level security;

do $$
declare t text;
begin
  foreach t in array array['pastas','historias','eventos','visitas','mensagens','atividades'] loop
    execute format('drop policy if exists tenant_isolation on %I', t);
    execute format(
      'create policy tenant_isolation on %I using (tenant_id in (select current_tenant_ids())) with check (tenant_id in (select current_tenant_ids()))', t);
  end loop;
end $$;

drop policy if exists tenant_isolation on selections;
create policy tenant_isolation on selections
  using (gallery_id in (select id from galleries where tenant_id in (select current_tenant_ids())))
  with check (gallery_id in (select id from galleries where tenant_id in (select current_tenant_ids())));

drop policy if exists tenant_isolation on gallery_clients;
create policy tenant_isolation on gallery_clients
  using (gallery_id in (select id from galleries where tenant_id in (select current_tenant_ids())))
  with check (gallery_id in (select id from galleries where tenant_id in (select current_tenant_ids())));

drop policy if exists tenant_isolation on order_items;
create policy tenant_isolation on order_items
  using (order_id in (select id from orders where tenant_id in (select current_tenant_ids())))
  with check (order_id in (select id from orders where tenant_id in (select current_tenant_ids())));

-- =============================================================
-- FUNÇÕES
-- =============================================================

create or replace function _aviso(p_tenant uuid, p_tipo text, p_texto text, p_link text)
returns void language sql security definer set search_path = public as $$
  insert into atividades (tenant_id, tipo, texto, link) values (p_tenant, p_tipo, left(p_texto, 300), p_link);
$$;
revoke execute on function _aviso(uuid, text, text, text) from public, anon, authenticated;

-- Devolve a galeria só se o visitante pode vê-la (publicada, no prazo, senha certa)
-- ou se quem pede é o próprio estúdio.
create or replace function _galeria_liberada(p_slug text, p_senha text)
returns galleries language plpgsql stable security definer set search_path = public, extensions as $$
declare g galleries;
begin
  select * into g from galleries where slug = p_slug;
  if not found then return null; end if;
  if g.tenant_id in (select current_tenant_ids()) then return g; end if;
  if not g.publicada then return null; end if;
  if g.expira_em is not null and g.expira_em < now() then return null; end if;
  if g.senha_hash is not null and (p_senha is null or crypt(p_senha, g.senha_hash) <> g.senha_hash) then
    return null;
  end if;
  return g;
end $$;
revoke execute on function _galeria_liberada(text, text) from public, anon, authenticated;

-- O estúdio define (ou tira) a senha da galeria.
create or replace function galeria_definir_senha(p_gallery uuid, p_senha text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  update galleries
     set senha_hash = case when coalesce(trim(p_senha), '') = '' then null
                           else crypt(trim(p_senha), gen_salt('bf')) end
   where id = p_gallery and tenant_id in (select current_tenant_ids());
end $$;

-- A galeria como o cliente vê.
create or replace function galeria_abrir(p_slug text, p_senha text default null, p_visitante text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  g galleries; p projects; t tenants; dono boolean; basico jsonb; capa text; ve_original boolean;
begin
  select * into g from galleries where slug = p_slug;
  if not found then return jsonb_build_object('estado', 'nao_encontrada'); end if;
  dono := g.tenant_id in (select current_tenant_ids());
  select * into p from projects where id = g.project_id;
  select * into t from tenants where id = g.tenant_id;

  select coalesce(a.chave_preview, a.chave_original) into capa
    from assets a
   where a.project_id = g.project_id and a.excluido_em is null and a.tipo = 'image'
   order by (a.id = g.capa_asset_id) desc, a.ordem
   limit 1;

  basico := jsonb_build_object('titulo', p.titulo, 'estudio', t.nome, 'estudio_slug', t.slug, 'logo', t.logo_chave);

  if not dono then
    if not g.publicada then return jsonb_build_object('estado', 'nao_encontrada'); end if;
    if g.expira_em is not null and g.expira_em < now() then
      return basico || jsonb_build_object('estado', 'expirada', 'whatsapp', t.whatsapp);
    end if;
    if g.senha_hash is not null and (p_senha is null or crypt(p_senha, g.senha_hash) <> g.senha_hash) then
      return basico || jsonb_build_object('estado', 'senha', 'erro', p_senha is not null);
    end if;
  end if;

  ve_original := dono or (g.download_liberado and g.tipo <> 'venda');

  return basico || jsonb_build_object(
    'estado', 'ok',
    'dono', dono,
    'publicada', g.publicada,
    'slug', g.slug,
    'tipo', g.tipo,
    'cliente', p.cliente_nome,
    'projeto_tipo', p.tipo,
    'mensagem', g.mensagem,
    'download', g.download_liberado and g.tipo <> 'venda',
    'marca', g.marca_dagua,
    'limite', g.limite_selecao,
    'preco', g.preco_foto_centavos,
    'estilo', g.estilo,
    'pedir_email', g.pedir_email,
    'avaliacoes', g.avaliacoes_ativas,
    'expira_em', g.expira_em,
    'capa', capa,
    'whatsapp', t.whatsapp,
    'instagram', t.instagram,
    'tem_pix', t.pix_chave is not null,
    'pastas', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'nome', f.nome) order by f.ordem, f.criado_em)
                          from pastas f where f.project_id = g.project_id), '[]'::jsonb),
    'itens', coalesce((select jsonb_agg(jsonb_build_object(
                          'id', a.id, 'tipo', a.tipo, 'nome', a.nome_arquivo,
                          'w', a.largura, 'h', a.altura, 'pasta', a.pasta_id,
                          'ver', coalesce(a.chave_preview, a.chave_original),
                          'mini', coalesce(a.chave_thumb, a.chave_preview, a.chave_original),
                          'orig', case when ve_original then a.chave_original end
                        ) order by a.ordem, a.criado_em)
                         from assets a
                        where a.project_id = g.project_id and a.excluido_em is null and a.status = 'ready'), '[]'::jsonb),
    'favoritos', coalesce((select jsonb_agg(s.asset_id) from selections s
                            where s.gallery_id = g.id and p_visitante is not null and s.visitante = p_visitante), '[]'::jsonb),
    'recados', (select jsonb_object_agg(s.asset_id, s.comentario) from selections s
                 where s.gallery_id = g.id and p_visitante is not null and s.visitante = p_visitante
                   and s.comentario is not null),
    'visitante', (select jsonb_build_object('nome', c.nome, 'email', c.email, 'enviada_em', c.enviada_em)
                    from gallery_clients c where c.gallery_id = g.id and c.visitante = p_visitante)
  );
end $$;

-- Quem está olhando a galeria se apresenta (nome e contato).
create or replace function galeria_identificar(p_slug text, p_senha text, p_visitante text, p_nome text, p_email text, p_whatsapp text default null)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare g galleries;
begin
  g := _galeria_liberada(p_slug, p_senha);
  if g.id is null or coalesce(p_visitante, '') = '' then return false; end if;
  insert into gallery_clients (gallery_id, visitante, nome, email, whatsapp)
  values (g.id, left(p_visitante, 64), left(p_nome, 120), left(p_email, 160), left(p_whatsapp, 30))
  on conflict (gallery_id, visitante) do update
    set nome = excluded.nome, email = excluded.email, whatsapp = excluded.whatsapp;
  return true;
end $$;

-- Marca ou desmarca uma favorita.
create or replace function galeria_favoritar(p_slug text, p_senha text, p_visitante text, p_asset uuid, p_on boolean)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare g galleries; total int;
begin
  g := _galeria_liberada(p_slug, p_senha);
  if g.id is null or coalesce(p_visitante, '') = '' then return jsonb_build_object('ok', false, 'motivo', 'acesso'); end if;
  if not exists (select 1 from assets where id = p_asset and project_id = g.project_id and excluido_em is null) then
    return jsonb_build_object('ok', false, 'motivo', 'item');
  end if;
  if p_on then
    select count(*) into total from selections where gallery_id = g.id and visitante = p_visitante;
    if g.limite_selecao is not null and total >= g.limite_selecao
       and not exists (select 1 from selections where gallery_id = g.id and visitante = p_visitante and asset_id = p_asset) then
      return jsonb_build_object('ok', false, 'motivo', 'limite', 'limite', g.limite_selecao);
    end if;
    insert into selections (gallery_id, asset_id, visitante,
                            client_id)
    values (g.id, p_asset, left(p_visitante, 64),
            (select id from gallery_clients where gallery_id = g.id and visitante = p_visitante))
    on conflict (gallery_id, asset_id, visitante) do nothing;
  else
    delete from selections where gallery_id = g.id and asset_id = p_asset and visitante = p_visitante;
  end if;
  select count(*) into total from selections where gallery_id = g.id and visitante = p_visitante;
  return jsonb_build_object('ok', true, 'total', total);
end $$;

-- Comentário do cliente numa foto favorita.
create or replace function galeria_comentar(p_slug text, p_senha text, p_visitante text, p_asset uuid, p_texto text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare g galleries;
begin
  g := _galeria_liberada(p_slug, p_senha);
  if g.id is null then return false; end if;
  update selections set comentario = nullif(left(trim(p_texto), 500), '')
   where gallery_id = g.id and asset_id = p_asset and visitante = p_visitante;
  return found;
end $$;

-- O cliente avisa que terminou de escolher.
create or replace function galeria_enviar_selecao(p_slug text, p_senha text, p_visitante text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare g galleries; total int; quem text; titulo text;
begin
  g := _galeria_liberada(p_slug, p_senha);
  if g.id is null then return jsonb_build_object('ok', false); end if;
  select count(*) into total from selections where gallery_id = g.id and visitante = p_visitante;
  if total = 0 then return jsonb_build_object('ok', false, 'motivo', 'vazia'); end if;
  update gallery_clients set enviada_em = now() where gallery_id = g.id and visitante = p_visitante
    returning nome into quem;
  if not found then
    insert into gallery_clients (gallery_id, visitante, enviada_em) values (g.id, left(p_visitante, 64), now());
  end if;
  update selections s set client_id = c.id
    from gallery_clients c
   where s.gallery_id = g.id and s.visitante = p_visitante and c.gallery_id = g.id and c.visitante = p_visitante;
  select p.titulo into titulo from projects p where p.id = g.project_id;
  perform _aviso(g.tenant_id, 'selecao',
    coalesce(nullif(quem, ''), 'Um cliente') || ' enviou ' || total || ' favoritas em "' || titulo || '"',
    '/app/projeto/' || g.project_id);
  return jsonb_build_object('ok', true, 'total', total);
end $$;

-- Avaliação deixada pelo cliente na galeria (fica aguardando o estúdio aprovar).
create or replace function galeria_avaliar(p_slug text, p_senha text, p_nome text, p_nota int, p_texto text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare g galleries;
begin
  g := _galeria_liberada(p_slug, p_senha);
  if g.id is null or not g.avaliacoes_ativas or p_nota not between 1 and 5 then return false; end if;
  insert into reviews (gallery_id, tenant_id, nota, texto, nome)
  values (g.id, g.tenant_id, p_nota, nullif(left(trim(p_texto), 1000), ''), nullif(left(trim(p_nome), 120), ''));
  perform _aviso(g.tenant_id, 'avaliacao',
    coalesce(nullif(trim(p_nome), ''), 'Um cliente') || ' deixou uma avaliação de ' || p_nota || ' estrelas',
    '/app/avaliacoes');
  return true;
end $$;

-- Conta uma visita (site, galeria, loja, cartão ou história).
create or replace function registrar_visita(p_tipo text, p_slug text, p_ref text default null)
returns void language plpgsql security definer set search_path = public as $$
declare alvo uuid;
begin
  if p_tipo not in ('site', 'galeria', 'loja', 'cartao', 'historia') then return; end if;
  if p_tipo = 'galeria' then
    update galleries set visualizacoes = visualizacoes + 1
     where slug = p_slug and publicada and tenant_id not in (select current_tenant_ids())
     returning tenant_id into alvo;
  else
    select id into alvo from tenants where slug = p_slug and id not in (select current_tenant_ids());
    if p_tipo = 'historia' and alvo is not null then
      update historias set visualizacoes = visualizacoes + 1 where tenant_id = alvo and slug = p_ref and publicada;
    end if;
  end if;
  if alvo is null then return; end if;
  insert into visitas (tenant_id, tipo, ref) values (alvo, p_tipo, left(coalesce(p_ref, p_slug), 120));
end $$;

-- O site público do estúdio, inteiro, numa chamada.
create or replace function site_abrir(p_slug text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare t tenants; dono boolean;
begin
  select * into t from tenants where slug = p_slug;
  if not found then return null; end if;
  dono := t.id in (select current_tenant_ids());
  return jsonb_build_object(
    'dono', dono,
    'estudio', jsonb_build_object(
      'nome', t.nome, 'slug', t.slug, 'logo', t.logo_chave, 'capa', t.capa_chave, 'bio', t.bio, 'cidade', t.cidade,
      'email', t.email_contato, 'whatsapp', t.whatsapp, 'instagram', t.instagram, 'facebook', t.facebook,
      'youtube', t.youtube, 'tiktok', t.tiktok, 'tema', t.tema, 'cor', t.cor_destaque, 'fonte', t.fonte,
      'seo_titulo', t.seo_titulo, 'seo_descricao', t.seo_descricao,
      'tem_termos', coalesce(trim(t.termos), '') <> '', 'tem_privacidade', coalesce(trim(t.privacidade), '') <> '',
      'tem_pix', t.pix_chave is not null, 'cartao', t.cartao, 'integracoes', t.integracoes),
    'paginas', coalesce((select jsonb_agg(jsonb_build_object(
                  'slug', s.slug, 'titulo', s.titulo, 'tipo', s.tipo, 'no_menu', s.no_menu, 'ordem', s.ordem,
                  'resumo', s.resumo, 'capa', s.capa_chave, 'seo_descricao', s.seo_descricao,
                  'blocos', s.blocos, 'publicada', s.publicada, 'criado_em', s.criado_em)
                  order by s.ordem, s.criado_em)
                from site_pages s where s.tenant_id = t.id and (s.publicada or dono)), '[]'::jsonb),
    'galerias', coalesce((select jsonb_agg(x) from (
                  select jsonb_build_object(
                    'slug', g.slug, 'titulo', p.titulo, 'tipo', p.tipo,
                    'total', (select count(*) from assets a where a.project_id = p.id and a.excluido_em is null),
                    'capa', (select coalesce(a.chave_preview, a.chave_original) from assets a
                              where a.project_id = p.id and a.excluido_em is null and a.tipo = 'image'
                              order by (a.id = g.capa_asset_id) desc, a.ordem limit 1)) as x
                    from galleries g join projects p on p.id = g.project_id
                   where g.tenant_id = t.id and g.publicada and g.no_portfolio and g.senha_hash is null
                     and (g.expira_em is null or g.expira_em > now())
                   order by p.criado_em desc) q), '[]'::jsonb),
    'fotos', coalesce((select jsonb_agg(x) from (
                  select jsonb_build_object('ver', coalesce(a.chave_preview, a.chave_original),
                                            'mini', coalesce(a.chave_thumb, a.chave_preview, a.chave_original),
                                            'w', a.largura, 'h', a.altura, 'galeria', g.slug) as x
                    from assets a join galleries g on g.project_id = a.project_id
                   where g.tenant_id = t.id and g.publicada and g.no_portfolio and g.senha_hash is null
                     and (g.expira_em is null or g.expira_em > now())
                     and a.excluido_em is null and a.tipo = 'image' and a.status = 'ready'
                   order by a.criado_em desc limit 60) q), '[]'::jsonb),
    'avaliacoes', coalesce((select jsonb_agg(jsonb_build_object('nome', r.nome, 'nota', r.nota, 'texto', r.texto,
                                                                 'criado_em', r.criado_em) order by r.criado_em desc)
                  from reviews r where r.tenant_id = t.id and r.aprovado), '[]'::jsonb),
    'produtos', coalesce((select jsonb_agg(jsonb_build_object('id', pr.id, 'nome', pr.nome, 'descricao', pr.descricao,
                                                               'preco', pr.preco_centavos, 'tipo', pr.tipo,
                                                               'imagem', pr.imagem_chave) order by pr.ordem, pr.criado_em)
                  from products pr where pr.tenant_id = t.id and pr.ativo), '[]'::jsonb),
    'historias', coalesce((select jsonb_agg(jsonb_build_object('slug', h.slug, 'titulo', h.titulo, 'capa', h.capa_chave,
                                                                'total', jsonb_array_length(h.slides))
                                             order by h.criado_em desc)
                  from historias h where h.tenant_id = t.id and h.publicada), '[]'::jsonb)
  );
end $$;

-- Texto dos termos ou da política de privacidade do estúdio.
create or replace function site_juridico(p_slug text, p_qual text)
returns text language sql stable security definer set search_path = public as $$
  select case when p_qual = 'termos' then termos else privacidade end from tenants where slug = p_slug;
$$;

-- Uma história publicada.
create or replace function historia_abrir(p_estudio text, p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('titulo', h.titulo, 'slug', h.slug, 'slides', h.slides, 'capa', h.capa_chave,
                            'estudio', t.nome, 'estudio_slug', t.slug, 'logo', t.logo_chave, 'whatsapp', t.whatsapp)
    from historias h join tenants t on t.id = h.tenant_id
   where t.slug = p_estudio and h.slug = p_slug
     and (h.publicada or t.id in (select current_tenant_ids()));
$$;

-- Mensagem do formulário de contato do site.
create or replace function mensagem_enviar(p_estudio text, p_nome text, p_email text, p_whatsapp text, p_texto text)
returns boolean language plpgsql security definer set search_path = public as $$
declare alvo uuid;
begin
  select id into alvo from tenants where slug = p_estudio;
  if alvo is null or coalesce(trim(p_nome), '') = '' or coalesce(trim(p_texto), '') = '' then return false; end if;
  insert into mensagens (tenant_id, nome, email, whatsapp, texto)
  values (alvo, left(trim(p_nome), 120), nullif(left(trim(p_email), 160), ''),
          nullif(left(trim(p_whatsapp), 30), ''), left(trim(p_texto), 2000));
  perform _aviso(alvo, 'mensagem', left(trim(p_nome), 60) || ' mandou uma mensagem pelo site', '/app/ajustes/mensagens');
  return true;
end $$;

-- Cria um pedido (loja do site ou fotos de uma galeria de venda).
-- p_itens: [{"produto": uuid, "qtd": n}] e/ou [{"asset": uuid}]
-- Os preços vêm sempre do banco, nunca do navegador.
create or replace function pedido_criar(p_estudio text, p_nome text, p_email text, p_whatsapp text,
                                        p_itens jsonb, p_galeria text default null, p_senha text default null,
                                        p_obs text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  t tenants; g galleries; pedido orders; it jsonb; pr products; a assets; total int := 0; n int;
begin
  select * into t from tenants where slug = p_estudio;
  if not found then return jsonb_build_object('ok', false, 'motivo', 'estudio'); end if;
  if coalesce(trim(p_nome), '') = '' then return jsonb_build_object('ok', false, 'motivo', 'nome'); end if;
  if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 or jsonb_array_length(p_itens) > 500 then
    return jsonb_build_object('ok', false, 'motivo', 'vazio');
  end if;
  if p_galeria is not null then
    g := _galeria_liberada(p_galeria, p_senha);
    if g.id is null or g.tenant_id <> t.id or g.tipo <> 'venda' or coalesce(g.preco_foto_centavos, 0) <= 0 then
      return jsonb_build_object('ok', false, 'motivo', 'galeria');
    end if;
  end if;

  insert into orders (tenant_id, gallery_id, cliente_nome, cliente_email, cliente_whatsapp, observacao, metodo_pagamento)
  values (t.id, g.id, left(trim(p_nome), 120), nullif(left(trim(p_email), 160), ''),
          nullif(left(trim(p_whatsapp), 30), ''), nullif(left(trim(p_obs), 1000), ''), 'pix')
  returning * into pedido;

  for it in select * from jsonb_array_elements(p_itens) loop
    if it ? 'produto' then
      select * into pr from products where id = (it->>'produto')::uuid and tenant_id = t.id and ativo;
      if found then
        n := greatest(1, least(99, coalesce((it->>'qtd')::int, 1)));
        insert into order_items (order_id, product_id, descricao, preco_centavos, quantidade)
        values (pedido.id, pr.id, pr.nome, pr.preco_centavos, n);
        total := total + pr.preco_centavos * n;
      end if;
    elsif it ? 'asset' and g.id is not null then
      select * into a from assets where id = (it->>'asset')::uuid and project_id = g.project_id and excluido_em is null;
      if found then
        insert into order_items (order_id, asset_id, descricao, preco_centavos, quantidade)
        values (pedido.id, a.id, a.nome_arquivo, g.preco_foto_centavos, 1);
        total := total + g.preco_foto_centavos;
      end if;
    end if;
  end loop;

  if total = 0 then
    delete from orders where id = pedido.id;
    return jsonb_build_object('ok', false, 'motivo', 'vazio');
  end if;
  update orders set total_centavos = total where id = pedido.id;
  perform _aviso(t.id, 'pedido',
    'Novo pedido de ' || left(trim(p_nome), 60) || ' — R$ ' || replace(to_char(total / 100.0, 'FM999999990.00'), '.', ','),
    '/app/loja');
  return jsonb_build_object('ok', true, 'token', pedido.token);
end $$;

-- O comprador acompanha o pedido pelo link. Depois de pago, os arquivos aparecem.
create or replace function pedido_ver(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'status', o.status, 'total', o.total_centavos, 'criado_em', o.criado_em, 'pago_em', o.pago_em,
    'nome', o.cliente_nome, 'codigo', upper(left(o.token, 8)),
    'estudio', jsonb_build_object('nome', t.nome, 'slug', t.slug, 'logo', t.logo_chave, 'whatsapp', t.whatsapp,
                                  'pix_chave', t.pix_chave, 'pix_nome', coalesce(t.pix_nome, t.nome),
                                  'pix_cidade', coalesce(t.pix_cidade, t.cidade)),
    'itens', coalesce((select jsonb_agg(jsonb_build_object(
                'descricao', i.descricao, 'preco', i.preco_centavos, 'qtd', i.quantidade,
                'mini', (select coalesce(a.chave_thumb, a.chave_preview) from assets a where a.id = i.asset_id),
                'arquivo', case when o.status = 'pago' then (select a.chave_original from assets a where a.id = i.asset_id) end))
              from order_items i where i.order_id = o.id), '[]'::jsonb))
    from orders o join tenants t on t.id = o.tenant_id
   where o.token = p_token;
$$;

grant execute on function
  galeria_abrir(text, text, text),
  galeria_identificar(text, text, text, text, text, text),
  galeria_favoritar(text, text, text, uuid, boolean),
  galeria_comentar(text, text, text, uuid, text),
  galeria_enviar_selecao(text, text, text),
  galeria_avaliar(text, text, text, int, text),
  registrar_visita(text, text, text),
  site_abrir(text),
  site_juridico(text, text),
  historia_abrir(text, text),
  mensagem_enviar(text, text, text, text, text),
  pedido_criar(text, text, text, text, jsonb, text, text, text),
  pedido_ver(text)
to anon, authenticated;
grant execute on function galeria_definir_senha(uuid, text) to authenticated;
