# Supabase database connection and fields

## A. Values to enter in Vercel

Open **Vercel → your project → Settings → Environment Variables** and create these variables:

| Variable name | Value to enter | Where to find it |
|---|---|---|
| `SUPABASE_URL` | The project URL, for example `https://YOUR_PROJECT_REF.supabase.co` | Supabase → Project Settings → API (or Data API) → Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | The server-side secret/service-role key for this Supabase project | Supabase → Project Settings → API Keys → Secret key / `service_role` key |

Choose Production, Preview and Development environments as appropriate, then save and redeploy. The URL and key must belong to the same Supabase project.

**Important:** `SUPABASE_SERVICE_ROLE_KEY` bypasses Row Level Security (RLS). It must exist only in Vercel's server environment and must never be named `VITE_SUPABASE_SERVICE_ROLE_KEY`, committed to Git, placed in frontend code, or sent to the browser. Do not paste the secret into ChatGPT or a public issue. If it is ever exposed, rotate it in Supabase.

The supplied project contained a publishable key hardcoded in the old browser-side Supabase client. That client has been removed from the frontend. A publishable key is designed for browser use, but the new architecture does not need it because the Python backend makes database requests.

## B. What the fields mean

### `SUPABASE_URL`
This identifies the Supabase project/server. It is not the dashboard website URL and not the database password. It normally has the form `https://<project-ref>.supabase.co`.

### `SUPABASE_SERVICE_ROLE_KEY`
This authenticates the Python server to Supabase with elevated database permissions. Use the secret/service-role key from the same project. Treat it like a database administrator password.

No direct PostgreSQL host, port, database name, username, or password is required by this implementation: the Python backend uses Supabase's API client, not a direct PostgreSQL connection string.

## C. Tables and columns expected by the supplied UI

These names preserve the original frontend's data model. Check the actual Supabase Table Editor before deploying; the repository includes more than one historical schema/migration set and some names are case-sensitive when quoted.

| Table/view | Fields read by this application | Purpose |
|---|---|---|
| `Cameras` | `Camera_ID`, `NOME`, `LOCAL_INSTALACAO`, `LIMITE_VEL`, `ESTADO_ACT`, `LATITUDE`, `LONGITUDE` | Camera identity, location, speed limit, state and map coordinates |
| `INFRACOES` | `ID_INFRACAO`, `Camera_ID`, `DATA_REGISTRO`, `Velocidade`, `Velocidade_Max`, `MATRICULA`, `NUM_AUTO`, `ESTADO`, `INDICE_CONF` | Speed violation records |
| `IMAGENS` | `ID_IMAGEM`, `ID_INFRACAO`, `IMAGEM` | Evidence image URL/path for an infraction |
| `MATRICULAS` | `ID_MATRICULA`, `ID_IMAGEM`, `MATRICULA`, `INDICE_CONF`, `REVISAO` | Plate-recognition results per image |
| `REVISOES` | `ID_REVISAO`, `ID_INFRACAO`, `ID_USUARIO`, `REVISAO`, `DATA_REVISAO` | Review status/history |
| `USUARIOS` (optional) | `ID_USUARIO`, `PERFIL`, `EMAIL`, `NOME` | Reviewer display name and role; if unavailable, the API still returns review history without reviewer identity |

The API's camera creation operation inserts the following values into `Cameras`:

- `NOME`: camera name (required)
- `LOCAL_INSTALACAO`: installation location/address (required)
- `LIMITE_VEL`: speed limit in km/h (optional)
- `ESTADO_ACT`: active/inactive flag
- `LATITUDE`: latitude in decimal degrees (optional)
- `LONGITUDE`: longitude in decimal degrees (optional)

The database must generate `Camera_ID` automatically (for example, a UUID default), or the insert will fail. Ensure `Camera_ID` is returned by the insert/select operation.

## D. Before first deployment, verify these details

1. All table/view names above exist exactly as written, including capitalization.
2. `Cameras.Camera_ID` has a default value and the table permits inserts from the backend service role.
3. `INFRACOES.Camera_ID` values match `Cameras.Camera_ID` values.
4. `DATA_REGISTRO` contains a full date/time if you expect the dashboard's last-24-hours and report periods to be accurate. A time-only column cannot support date-based reporting.
5. `IMAGENS.IMAGEM` contains a usable image URL or storage path that the browser can access. If the images are in a private Supabase Storage bucket, the API must generate signed URLs (not implemented in this initial backend).
6. `REVISOES.REVISAO` uses the status text `pendente` for the pending-review counter.
7. The `IMAGENS`, `MATRICULAS`, and `REVISOES` objects are tables or views accessible to the service role. If they are views, confirm their selected columns match this mapping.

## E. Security note before public launch

The original dashboard intentionally has no login. Moving Supabase credentials to the Python backend prevents the database secret from being exposed in browser code, but it does **not** make a public no-login dashboard private. The current API exposes read endpoints publicly and allows a public visitor to add cameras through `POST /api/cameras`. Anyone who discovers the website can potentially call those endpoints. Before using real enforcement/vehicle-owner data in production, add authentication and authorization (and restrict write routes to authorized operators), validate and limit incoming requests, and review the data protection/legal basis for displaying personal data. Do not assume a hidden URL or CORS restriction is authentication.

The frontend and API are deployed on the same Vercel origin, so browser CORS configuration is not needed for this setup. Authentication and authorization are still required to protect the API from direct non-browser requests.

## F. Current scope / limitations

- The dashboard pages and visual components are retained from the supplied Bolt project.
- Frontend reads and camera creation now call the Python API.
- Image verification in the supplied modal is still stored in that browser's `localStorage`; it is not yet shared between operators or persisted in Supabase.
- The repository's historical migrations include a separate lowercase schema (`cameras`, `detections`, `infractions`, etc.) as well as the uppercase Portuguese-style objects used by the supplied frontend. This backend follows the uppercase objects. Do not blindly run every migration against an existing database; first compare the live schema and select the migration history that matches it.

## Registos page: INFRACOES columns

The Registos page uses `GET /api/registros`. The Python service queries only these columns from `INFRACOES`:

`ID_INFRACAO, Camera_ID, DATA_REGISTRO, Velocidade, Velocidade_Max, MATRICULA, NUM_AUTO, ESTADO, INDICE_CONF`

No joins to `Cameras`, `REVISOES`, `IMAGENS` or `MATRICULAS` are used by this page endpoint. The Camera_ID and ESTADO controls filter only fields returned by `INFRACOES`.
