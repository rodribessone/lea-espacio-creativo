-- =========================================================
-- LEA Espacio Creativo — esquema de base de datos (Supabase)
-- Pegá TODO esto en: Supabase → SQL Editor → New query → Run
-- =========================================================

-- 1) Tabla de trabajos -----------------------------------
create table if not exists public.works (
  id          uuid primary key default gen_random_uuid(),
  title       text,
  category    text not null default 'otros',
  image_path  text not null,
  in_carousel boolean not null default false,
  created_at  timestamptz not null default now()
);

-- 2) Seguridad por filas (RLS) ---------------------------
alter table public.works enable row level security;

-- Cualquiera puede VER los trabajos (sitio público)
drop policy if exists "works_public_read" on public.works;
create policy "works_public_read"
  on public.works for select
  using (true);

-- Solo usuarios logueados (Lore) pueden crear / editar / borrar
drop policy if exists "works_auth_insert" on public.works;
create policy "works_auth_insert"
  on public.works for insert
  to authenticated with check (true);

drop policy if exists "works_auth_update" on public.works;
create policy "works_auth_update"
  on public.works for update
  to authenticated using (true) with check (true);

drop policy if exists "works_auth_delete" on public.works;
create policy "works_auth_delete"
  on public.works for delete
  to authenticated using (true);

-- 3) Storage: bucket público "works" --------------------
insert into storage.buckets (id, name, public)
values ('works', 'works', true)
on conflict (id) do nothing;

-- Lectura pública de las imágenes
drop policy if exists "works_storage_read" on storage.objects;
create policy "works_storage_read"
  on storage.objects for select
  using (bucket_id = 'works');

-- Subir / borrar imágenes solo si está logueada
drop policy if exists "works_storage_insert" on storage.objects;
create policy "works_storage_insert"
  on storage.objects for insert
  to authenticated with check (bucket_id = 'works');

drop policy if exists "works_storage_delete" on storage.objects;
create policy "works_storage_delete"
  on storage.objects for delete
  to authenticated using (bucket_id = 'works');

-- =========================================================
-- Después de correr esto:
--  • Authentication → Users → Add user  (creá el mail+clave de Lore)
--  • Authentication → Providers → Email: desactivá "Confirm email"
--    si querés que entre sin confirmar el correo.
-- =========================================================
