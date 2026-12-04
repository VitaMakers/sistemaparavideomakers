-- Avaliação enviada pelo link público do estúdio (sem galeria).
-- Fica aguardando o estúdio aprovar, como as demais.
create or replace function avaliacao_enviar(p_estudio text, p_nome text, p_nota int, p_texto text)
returns boolean language plpgsql security definer set search_path = public as $$
declare alvo uuid;
begin
  select id into alvo from tenants where slug = p_estudio;
  if alvo is null or p_nota not between 1 and 5 or coalesce(trim(p_nome), '') = '' then return false; end if;
  insert into reviews (tenant_id, nota, texto, nome)
  values (alvo, p_nota, nullif(left(trim(p_texto), 1000), ''), left(trim(p_nome), 120));
  perform _aviso(alvo, 'avaliacao', left(trim(p_nome), 60) || ' deixou uma avaliação de ' || p_nota || ' estrelas', '/app/avaliacoes');
  return true;
end $$;
grant execute on function avaliacao_enviar(text, text, int, text) to anon, authenticated;
