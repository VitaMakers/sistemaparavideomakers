-- =============================================================
-- Bootstrap de autenticação:
-- quando um usuário se cadastra (auth.users), cria automaticamente
-- o perfil, um estúdio (tenant) e o vínculo de dono (owner).
-- Roda como SECURITY DEFINER, então não depende de políticas RLS.
-- =============================================================

create or replace function handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  novo_tenant uuid;
  nome_estudio text;
  base_slug text;
  slug_final text;
  i int := 0;
begin
  -- perfil
  insert into profiles (id, nome)
  values (new.id, coalesce(new.raw_user_meta_data->>'nome', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;

  -- nome e slug do estúdio
  nome_estudio := coalesce(new.raw_user_meta_data->>'estudio', 'Meu estúdio');
  base_slug := regexp_replace(lower(coalesce(new.raw_user_meta_data->>'estudio', split_part(new.email,'@',1))), '[^a-z0-9]+', '-', 'g');
  base_slug := trim(both '-' from base_slug);
  if base_slug = '' then base_slug := 'estudio'; end if;
  slug_final := base_slug;

  -- garante slug único
  while exists (select 1 from tenants where slug = slug_final) loop
    i := i + 1;
    slug_final := base_slug || '-' || i::text;
  end loop;

  insert into tenants (nome, slug)
  values (nome_estudio, slug_final)
  returning id into novo_tenant;

  insert into tenant_members (tenant_id, user_id, papel)
  values (novo_tenant, new.id, 'owner');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Permite que o dono atualize/leia seu próprio estúdio (update do nome, domínio, etc.)
drop policy if exists member_updates on tenants;
create policy member_updates on tenants
  for update using (id in (select current_tenant_ids()))
  with check (id in (select current_tenant_ids()));
