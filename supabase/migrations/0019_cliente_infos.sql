-- Campo "Informações adicionais" que o cliente pode preencher ao se identificar.
alter table gallery_clients add column if not exists infos text;

-- Recria galeria_identificar aceitando p_infos. Mantém só a assinatura nova
-- (a antiga some) para não haver ambiguidade de overload no PostgREST.
drop function if exists galeria_identificar(text, text, text, text, text, text);

create or replace function galeria_identificar(
  p_slug text, p_senha text, p_visitante text, p_nome text, p_email text,
  p_whatsapp text default null, p_infos text default null)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare g galleries;
begin
  g := _galeria_liberada(p_slug, p_senha);
  if g.id is null or coalesce(p_visitante, '') = '' then return false; end if;
  insert into gallery_clients (gallery_id, visitante, nome, email, whatsapp, infos)
  values (g.id, left(p_visitante, 64), left(p_nome, 120), left(p_email, 160),
          left(p_whatsapp, 30), nullif(left(trim(p_infos), 500), ''))
  on conflict (gallery_id, visitante) do update
    set nome = excluded.nome, email = excluded.email, whatsapp = excluded.whatsapp,
        infos = coalesce(excluded.infos, gallery_clients.infos);
  return true;
end $$;

grant execute on function
  galeria_identificar(text, text, text, text, text, text, text)
to anon, authenticated;
