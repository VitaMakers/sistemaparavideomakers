-- =============================================================
-- Armazenamento de mídia (Supabase Storage)
-- Bucket "media": leitura pública (galerias entregues), escrita
-- restrita aos membros do tenant. Caminho: {tenant_id}/{project_id}/{asset_id}.ext
-- =============================================================

insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

-- Escrita (insert/update/delete) apenas na pasta do próprio tenant.
drop policy if exists "media tenant insert" on storage.objects;
create policy "media tenant insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'media'
    and (storage.foldername(name))[1]::uuid in (select current_tenant_ids())
  );

drop policy if exists "media tenant update" on storage.objects;
create policy "media tenant update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1]::uuid in (select current_tenant_ids())
  );

drop policy if exists "media tenant delete" on storage.objects;
create policy "media tenant delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1]::uuid in (select current_tenant_ids())
  );

-- Incremento atômico do uso de armazenamento do tenant.
create or replace function bump_tenant_storage(p_tenant uuid, p_delta bigint)
returns void
language sql
security definer set search_path = public
as $$
  update tenants
  set storage_usado_bytes = greatest(0, storage_usado_bytes + p_delta)
  where id = p_tenant
    and id in (select current_tenant_ids());
$$;
