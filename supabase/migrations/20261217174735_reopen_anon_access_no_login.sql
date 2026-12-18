/*
# Reopen read/write access for the login-free app

1. Purpose
   The login page is being removed for now, so the app talks to the database
   with the anon key again. The previous migration restricted all five data
   tables to signed-in users only, which would make the app unable to load
   any data without a session.

2. Modified Tables
   - `cameras`, `detections`, `infractions`, `reports`, `vehicles`:
     - New `anon` policies allow SELECT/INSERT/UPDATE (the app does not use
       DELETE), matching the earlier login-free behavior.
     - `anon` grants restored for those operations. Existing `authenticated`
       grants and policies are unchanged and harmless.

3. Kept
   - `profiles` table and its trigger remain (unused for now; no data loss).

4. Security note
   - This intentionally makes the dashboard data public-read/writable again.
     Acceptable while the app has no login; revisit when auth returns.
*/

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['cameras', 'detections', 'infractions', 'reports', 'vehicles']
  LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE ON %I TO anon;', t);
  END LOOP;
END $$;

DROP POLICY IF EXISTS "Anyone can view cameras" ON cameras;
CREATE POLICY "Anyone can view cameras" ON cameras FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Anyone can insert cameras" ON cameras;
CREATE POLICY "Anyone can insert cameras" ON cameras FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Anyone can update cameras" ON cameras;
CREATE POLICY "Anyone can update cameras" ON cameras FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can view detections" ON detections;
CREATE POLICY "Anyone can view detections" ON detections FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Anyone can insert detections" ON detections;
CREATE POLICY "Anyone can insert detections" ON detections FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Anyone can update detections" ON detections;
CREATE POLICY "Anyone can update detections" ON detections FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can view infractions" ON infractions;
CREATE POLICY "Anyone can view infractions" ON infractions FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Anyone can insert infractions" ON infractions;
CREATE POLICY "Anyone can insert infractions" ON infractions FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Anyone can update infractions" ON infractions;
CREATE POLICY "Anyone can update infractions" ON infractions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can view reports" ON reports;
CREATE POLICY "Anyone can view reports" ON reports FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Anyone can insert reports" ON reports;
CREATE POLICY "Anyone can insert reports" ON reports FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Anyone can update reports" ON reports;
CREATE POLICY "Anyone can update reports" ON reports FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can view vehicles" ON vehicles;
CREATE POLICY "Anyone can view vehicles" ON vehicles FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Anyone can insert vehicles" ON vehicles;
CREATE POLICY "Anyone can insert vehicles" ON vehicles FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Anyone can update vehicles" ON vehicles;
CREATE POLICY "Anyone can update vehicles" ON vehicles FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
