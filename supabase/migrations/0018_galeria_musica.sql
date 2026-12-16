-- Música opcional da apresentação (slideshow) da galeria. É um link para um
-- arquivo de áudio que o próprio fotógrafo informa (responsabilidade de direitos
-- autorais dele). Se vazio, a apresentação roda sem som.
alter table galleries add column if not exists musica_url text;

-- Recria a função que abre a galeria para o cliente, agora devolvendo também a
-- música. (Corpo idêntico ao de 0006, com o campo 'musica' a mais.)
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
    'musica', g.musica_url,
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
