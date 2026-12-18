/*
# Require sign-in for all data and add user profiles

1. Purpose
   The app is becoming login-only: main pages must be visible to signed-in
   users only, and all data must be protected accordingly. Previously every
   table was readable (and cameras insertable) by anonymous visitors.

2. Modified Tables
   - `cameras`, `detections`, `infractions`, `reports`, `vehicles`:
     - All `anon` (public) policies are removed; new policies allow access
       only to signed-in (`authenticated`) users.
     - All `anon` grants are revoked and replaced with `authenticated`
       grants for exactly the operations the app uses (SELECT, INSERT,
       UPDATE — the app does not use DELETE).
   - `app_settings`: DROPPED. It stored a single shared fake identity for the
     header. With real login, identity comes from the signed-in account, so
     this table is no longer needed. (It was introduced in this project and
     holds no referenced data.)

3. New Tables
   - `profiles` - display identity for each signed-in user
     - `id` (uuid, primary key, matches the auth user's id)
     - `user_name` (text) - display name shown in the header
     - `user_role` (text, default 'System Administrator') - role shown in header
     - `created_at` / `updated_at` (timestamps)
   - A trigger creates a profile row automatically whenever a new account is
     registered, so every user always has one.

4. Security
   - RLS enabled on `profiles`; users can SELECT/UPDATE only their own row.
   - EXECUTE on the trigger function is revoked from PUBLIC/anon (it is only
     meant to run internally on sign-up).
   - All five data tables are now invisible to anonymous visitors.

5. Notes
   - This dashboard is a shared operations tool: all signed-in users see the
     same camera/detection data. Per-user isolation applies to profiles only.
*/

-- 1. Profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  user_name text NOT NULL,
  user_role text NOT NULL DEFAULT 'System Administrator',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT, UPDATE ON profiles TO authenticated;

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 2. Auto-create a profile on sign-up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, user_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon;

-- 3. Remove the old shared-identity table
DROP TABLE IF EXISTS app_settings;

-- 4. Lock the five data tables down to signed-in users
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['cameras', 'detections', 'infractions', 'reports', 'vehicles']
  LOOP
    EXECUTE format('REVOKE ALL ON %I FROM anon;', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE ON %I TO authenticated;', t);
  END LOOP;
END $$;

-- Cameras
DROP POLICY IF EXISTS "Cameras are viewable by everyone" ON cameras;
DROP POLICY IF EXISTS "Only authenticated users can insert cameras" ON cameras;
DROP POLICY IF EXISTS "Only authenticated users can update cameras" ON cameras;
DROP POLICY IF EXISTS "Anyone can insert cameras" ON cameras;

CREATE POLICY "Authenticated users can view cameras"
  ON cameras FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert cameras"
  ON cameras FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update cameras"
  ON cameras FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Detections
DROP POLICY IF EXISTS "Detections are viewable by everyone" ON detections;
DROP POLICY IF EXISTS "Only authenticated users can insert detections" ON detections;
DROP POLICY IF EXISTS "Only authenticated users can update detections" ON detections;

CREATE POLICY "Authenticated users can view detections"
  ON detections FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert detections"
  ON detections FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update detections"
  ON detections FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Infractions
DROP POLICY IF EXISTS "Infractions are viewable by everyone" ON infractions;
DROP POLICY IF EXISTS "Only authenticated users can insert infractions" ON infractions;
DROP POLICY IF EXISTS "Only authenticated users can update infractions" ON infractions;

CREATE POLICY "Authenticated users can view infractions"
  ON infractions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert infractions"
  ON infractions FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update infractions"
  ON infractions FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Reports
DROP POLICY IF EXISTS "Reports are viewable by everyone" ON reports;
DROP POLICY IF EXISTS "Only authenticated users can insert reports" ON reports;
DROP POLICY IF EXISTS "Only authenticated users can update reports" ON reports;

CREATE POLICY "Authenticated users can view reports"
  ON reports FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert reports"
  ON reports FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update reports"
  ON reports FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Vehicles
DROP POLICY IF EXISTS "Vehicles are viewable by everyone" ON vehicles;
DROP POLICY IF EXISTS "Only authenticated users can insert vehicles" ON vehicles;
DROP POLICY IF EXISTS "Only authenticated users can update vehicles" ON vehicles;

CREATE POLICY "Authenticated users can view vehicles"
  ON vehicles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert vehicles"
  ON vehicles FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update vehicles"
  ON vehicles FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
