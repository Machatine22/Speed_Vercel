# Project memory

## Product intent & audience

- Traffic/surveillance camera monitoring dashboard: map view of cameras, camera details, camera list, plus detections, infractions, reports, and vehicles records.
- Portuguese-speaking user (UI in Portuguese, e.g. "Adicionar Câmara"); audience is operations/admin staff managing cameras.
- Admin users can add new cameras; any visitor can edit their displayed name/role (device-local, not account-based).
- Infraction detail includes an image-verification workflow: reviewer can mark evidence images as verified.

## Brand personality & voice

- Professional, academic, institutional tone; concise UI labels in Portuguese.

## Visual design & UX direction

- Vite + React, JSX, Tailwind CSS, lucide-react icons (no extra UI libraries).
- Base aesthetic: restrained academic grayscale — white surfaces, hairline gray borders, flat cards, serif headings (Source Serif 4) + sans body (Inter), grayscale map tiles.
- **Selective color accents (user-requested, keep minimal):** green for positive states (active cameras, "Conforme", processed infractions, verified images, upward trends), red for attention (critical infractions, notification dot, items in review), blue for informational/pending states. Applied as small dots, badge accents, and button tints — most of the UI stays grayscale.
- Map marker click opens camera summary popup with subtle status accents.
- Infraction detail modal: images shown grayscale until verified; "Verificar Imagem" toggles verification — green "Verificada" badge, filter lifts to color, button turns green. Add-camera form: name, location, coordinates, active/inactive status.

## Decisions, constraints & rationale

- Data (cameras, detections, infractions, reports, vehicles) lives in Supabase tables; map and list read live from the DB. Supabase already integrated — do not re-provision or reconnect.
- **Auth removed (user request):** login page deleted; app opens directly into dashboard. Supabase Auth gate and RLS restriction relaxed so DB reads/writes work without a session. Login can be restored on request.
- Name/role edits persist on the device (local storage) rather than a per-account profiles table.
- Security tradeoff acknowledged: without login, anyone visiting the site can view and modify data.
- Image verification state is currently device-local (per infraction); a verification column was prepared in the DB — wiring the toggle to persist centrally is a planned follow-up.
- Full academic/grayscale redesign completed across all screens; functionality (add cameras, edit profile, filters, exports, verification, navigation) preserved; build passes.

## Open questions & assumptions

- "Change the user" interpreted as editing one's own header name/role, not account switching.
- Whether to persist image verification centrally in Supabase (shared across users) — awaiting user confirmation.
- Coordinate entry is manual; geocoding or map-click-to-place may be desirable later.
- Roles are free-text; no role-based permissions model exists yet.
- Auth reintroduction undecided; restoring login page and RLS is straightforward if requested.