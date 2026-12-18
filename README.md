# Speed Monitoring Dashboard

A Vite + React + TypeScript frontend with a Python FastAPI backend, deployed together on Vercel. The existing Portuguese dashboard UI is retained; frontend database calls now go through `/api` rather than connecting directly to Supabase.

## 1. Project structure

```text
Speed-Final-main/
├── api/
│   └── [...path].py             # Vercel catch-all Python Function
├── backend/
│   └── app/
│       ├── __init__.py
│       ├── database.py          # Creates the server-side Supabase client
│       ├── main.py              # FastAPI routes and request handling
│       ├── schemas.py           # Request validation (e.g. new camera)
│       └── services.py          # Database queries and data transformation
├── docs/
│   └── DATABASE-SETUP.md       # Supabase and Vercel environment setup
├── public/                     # Existing static assets and HTML pages
├── src/
│   ├── components/              # Existing UI components/modals
│   ├── pages/                   # Existing dashboard pages
│   ├── lib/
│   │   ├── db.ts                # Frontend API client (fetch /api/...)
│   │   ├── format.ts            # Existing formatting helpers
│   │   └── supabase.ts          # Shared TypeScript data types only
│   ├── App.tsx
│   └── main.tsx
├── supabase/
│   └── migrations/              # Existing SQL migrations/schema history
├── .env.example                 # Names of required environment variables (no secrets)
├── requirements.txt             # Python dependencies installed by Vercel
├── vercel.json                  # Vercel project/build configuration
├── package.json                 # Frontend dependencies and scripts
└── vite.config.ts
```

## 2. Run locally

### Frontend

```bash
npm install
npm run dev
```

### Python API

Use a second terminal from the project root:

```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate
pip install -r requirements.txt
```

Create a `.env` file in the project root using `.env.example` as a template. The Vercel deployment reads the same variable names from its project settings. For local development, export the variables in your terminal or use Vercel CLI (`vercel dev`) so the frontend and API share the same origin and `/api` routes.

For example, PowerShell:

```powershell
$env:SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY="YOUR_SECRET_KEY"
uvicorn backend.app.main:app --reload
```

The API health check is `http://127.0.0.1:8000/api/health`. When running Vite separately on port 5173, its configured proxy forwards `/api` to `http://127.0.0.1:8000`.

## 3. Deploy to Vercel

1. Push this project to a Git repository, or import the folder into Vercel.
2. In Vercel, select the project root (the folder containing `package.json` and `vercel.json`).
3. Set the framework preset to **Vite** if Vercel does not detect it automatically.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Add the two server environment variables documented in `docs/DATABASE-SETUP.md`.
7. Deploy. Test `https://YOUR-DEPLOYMENT.vercel.app/api/health` and then open the dashboard.

Do not add the Supabase service-role/secret key to any `VITE_...` variable. Vite variables are bundled into browser JavaScript and are public.

## 4. API routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Confirms the Python function is running |
| GET | `/api/cameras` | Lists cameras |
| POST | `/api/cameras` | Creates a camera |
| GET | `/api/infractions?limit=1000&cameraId=...` | Lists infractions, optionally filtered by camera |
| GET | `/api/infractions/{id}/details` | Loads images, plate reads and review history |
| GET | `/api/statistics` | Dashboard statistics |
| GET | `/api/reviews/pending-count` | Number of pending reviews |

## 5. Database expectations

The Python service intentionally uses the database object names and column names already referenced by the supplied frontend: `Cameras`, `INFRACOES`, `IMAGENS`, `MATRICULAS`, `REVISOES`, and optionally `USUARIOS`. See `docs/DATABASE-SETUP.md` for the field mapping and important checks.
