-- Run this once in the Supabase SQL Editor.
-- It prepares the database for the dashboard (see notes at each step).

-- 1) The map needs coordinates, and new cameras need an automatic ID.
alter table "Cameras"
  add column if not exists "LATITUDE"  float8,
  add column if not exists "LONGITUDE" float8,
  alter column "Camera_ID" set default gen_random_uuid();

-- 2) RECOMMENDED: DATA_REGISTRO is currently "timetz" (time of day only, no date).
--    Reports, "last 24 hours" and monthly charts need a full timestamp.
--    Existing rows get today's date; new rows get the current date and time.
alter table "INFRACOES"
  alter column "DATA_REGISTRO" type timestamptz
  using (current_date + "DATA_REGISTRO");
alter table "INFRACOES"
  alter column "DATA_REGISTRO" set default now();

-- 3) Read access for the dashboard (public key).
grant select on "Cameras", "INFRACOES", "IMAGENS", "MATRICULAS", "REVISOES" to anon, authenticated;
grant insert on "Cameras" to anon, authenticated;

alter table "Cameras"    enable row level security;
alter table "INFRACOES"  enable row level security;
alter table "IMAGENS"    enable row level security;
alter table "MATRICULAS" enable row level security;
alter table "REVISOES"   enable row level security;

drop policy if exists "dashboard ler cameras"    on "Cameras";
drop policy if exists "dashboard criar cameras"  on "Cameras";
drop policy if exists "dashboard ler infracoes"  on "INFRACOES";
drop policy if exists "dashboard ler imagens"    on "IMAGENS";
drop policy if exists "dashboard ler matriculas" on "MATRICULAS";
drop policy if exists "dashboard ler revisoes"   on "REVISOES";

create policy "dashboard ler cameras"    on "Cameras"    for select to anon, authenticated using (true);
create policy "dashboard criar cameras"  on "Cameras"    for insert to anon, authenticated with check (true);
create policy "dashboard ler infracoes"  on "INFRACOES"  for select to anon, authenticated using (true);
create policy "dashboard ler imagens"    on "IMAGENS"    for select to anon, authenticated using (true);
create policy "dashboard ler matriculas" on "MATRICULAS" for select to anon, authenticated using (true);
create policy "dashboard ler revisoes"   on "REVISOES"   for select to anon, authenticated using (true);

-- USUARIOS holds emails, so it is NOT opened to the public key.
-- The detail window then shows "Sem revisor atribuído" instead of the reviewer's name.
-- To show names (only once the dashboard has a login), use:
--   grant select on "USUARIOS" to authenticated;
--   alter table "USUARIOS" enable row level security;
--   create policy "dashboard ler usuarios" on "USUARIOS" for select to authenticated using (true);

-- NOTE: without a login, anyone who opens the dashboard can read this data and add cameras.
-- Replace "anon, authenticated" with "authenticated" once the dashboard has a login.
-- Your Edge Function and database triggers are not affected by these policies.
