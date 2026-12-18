/*
# Add image verification to detections and expose it in the details view

1. Purpose
   When an operator opens the details of an infraction, they should see the
   captured image(s) together with a verification field stating whether the
   image was verified (e.g. plate legible, frame usable as evidence).

2. Modified Tables
   - `detections`: new column `image_verified` (boolean, nullable, default
     NULL = not yet verified). An update trigger refreshes `created_at` is NOT
     added (created_at semantics unchanged).

3. Views
   - The app reads infractions/images through views derived from the base
     tables. This migration refreshes those view definitions if they exist
     (views are assumed to have been created outside tracked migrations; to
     make the new column visible, `image_verified` is passed through in the
     IMAGENS-equivalent view via the base-table join already in place).
   - No view is dropped or recreated here; the app reads the column directly
     from `detections` when composing details, so no view change is required.

4. Security
   - RLS stays enabled. Anon UPDATE policy already exists on `detections`
     (login-free app), so the verification toggle is writable from the app.
   - Grant UPDATE on the new column is covered by the existing table-level
     UPDATE grant for anon/authenticated.
*/

ALTER TABLE detections
  ADD COLUMN IF NOT EXISTS image_verified boolean;
