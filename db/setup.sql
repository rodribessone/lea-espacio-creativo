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

-- 4) Categorías personalizadas -----------------------------
-- Las básicas viven en el código; acá se guardan solo las que suma Lore.
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  key        text not null unique,
  label      text not null,
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;

-- Cualquiera puede VER las categorías (sitio público)
drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read"
  on public.categories for select
  using (true);

-- Solo Lore (logueada) puede crear / borrar
drop policy if exists "categories_auth_insert" on public.categories;
create policy "categories_auth_insert"
  on public.categories for insert
  to authenticated with check (true);

drop policy if exists "categories_auth_delete" on public.categories;
create policy "categories_auth_delete"
  on public.categories for delete
  to authenticated using (true);

-- 5) Diseños del probador ----------------------------------
-- Los 12 diseños base viven en el código (assets/designs);
-- acá se guardan los que sube Lore desde el panel.
create table if not exists public.designs (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  category   text not null default 'varios',
  image_path text not null,
  created_at timestamptz not null default now()
);

alter table public.designs enable row level security;

drop policy if exists "designs_public_read" on public.designs;
create policy "designs_public_read"
  on public.designs for select
  using (true);

drop policy if exists "designs_auth_insert" on public.designs;
create policy "designs_auth_insert"
  on public.designs for insert
  to authenticated with check (true);

drop policy if exists "designs_auth_delete" on public.designs;
create policy "designs_auth_delete"
  on public.designs for delete
  to authenticated using (true);

-- 6) Categorías de diseños (fútbol, argentina, series…) -----
create table if not exists public.design_categories (
  id         uuid primary key default gen_random_uuid(),
  key        text not null unique,
  label      text not null,
  created_at timestamptz not null default now()
);

alter table public.design_categories enable row level security;

drop policy if exists "design_categories_public_read" on public.design_categories;
create policy "design_categories_public_read"
  on public.design_categories for select
  using (true);

drop policy if exists "design_categories_auth_insert" on public.design_categories;
create policy "design_categories_auth_insert"
  on public.design_categories for insert
  to authenticated with check (true);

drop policy if exists "design_categories_auth_delete" on public.design_categories;
create policy "design_categories_auth_delete"
  on public.design_categories for delete
  to authenticated using (true);

-- 7) Storage: bucket público "designs" ----------------------
insert into storage.buckets (id, name, public)
values ('designs', 'designs', true)
on conflict (id) do nothing;

drop policy if exists "designs_storage_read" on storage.objects;
create policy "designs_storage_read"
  on storage.objects for select
  using (bucket_id = 'designs');

drop policy if exists "designs_storage_insert" on storage.objects;
create policy "designs_storage_insert"
  on storage.objects for insert
  to authenticated with check (bucket_id = 'designs');

drop policy if exists "designs_storage_delete" on storage.objects;
create policy "designs_storage_delete"
  on storage.objects for delete
  to authenticated using (bucket_id = 'designs');

-- 8) Visitas (contador semanal del panel) ------------------
-- Cada visita al sitio inserta una fila (deduplicada por día en el navegador).
create table if not exists public.visits (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);

alter table public.visits enable row level security;

-- Cualquiera (visitante anónimo) puede registrar su visita
drop policy if exists "visits_anon_insert" on public.visits;
create policy "visits_anon_insert"
  on public.visits for insert
  to anon, authenticated with check (true);

-- Solo Lore (logueada) ve el conteo
drop policy if exists "visits_auth_read" on public.visits;
create policy "visits_auth_read"
  on public.visits for select
  to authenticated using (true);

-- =========================================================
-- Después de correr esto:
--  • Authentication → Users → Add user  (creá el mail+clave de Lore)
--  • Authentication → Providers → Email: desactivá "Confirm email"
--    si querés que entre sin confirmar el correo.
-- =========================================================
