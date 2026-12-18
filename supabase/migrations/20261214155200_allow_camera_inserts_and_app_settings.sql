/*
# Allow camera inserts from the app and add a user-settings table

1. Purpose
   The app runs without sign-in, so every request uses the anon key. The cameras
   table previously only allowed INSERT/UPDATE for signed-in (authenticated)
   users, which made adding a camera from the app impossible.

2. Modified Tables
   - `cameras`: added an INSERT policy for `anon, authenticated` so the app can
     add new cameras. Existing read policy is unchanged.

3. New Tables
   - `app_settings` - single-row table holding the current operator identity
     - `id` (integer, primary key, always 1)
     - `user_name` (text, default 'Admin User') - name shown in the header
     - `user_role` (text, default 'System Administrator') - role shown in the header
     - `updated_at` (timestamp)

4. Security
   - RLS enabled on `app_settings`; SELECT/INSERT/UPDATE allowed to
     `anon, authenticated` because the app is intentionally single-tenant and
     shared (no sign-in screen).
   - Grants given explicitly to the roles the policies target.

5. Notes
   - The settings row is seeded with defaults and reused via ON CONFLICT.
*/

DROP POLICY IF EXISTS "Anyone can insert cameras" ON cameras;

CREATE POLICY "Anyone can insert cameras"
  ON cameras
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE TABLE IF NOT EXISTS app_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  user_name text NOT NULL DEFAULT 'Admin User',
  user_role text NOT NULL DEFAULT 'System Administrator',
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON app_settings TO anon, authenticated;

DROP POLICY IF EXISTS "App settings are viewable by everyone" ON app_settings;
CREATE POLICY "App settings are viewable by everyone"
  ON app_settings
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Anyone can update app settings" ON app_settings;
CREATE POLICY "Anyone can update app settings"
  ON app_settings
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

INSERT INTO app_settings (id) VALUES (1)
  ON CONFLICT (id) DO NOTHING;
