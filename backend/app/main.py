from fastapi import FastAPI, HTTPException, Query
from backend.app.schemas import CameraCreate
from backend.app import services

app = FastAPI(title="Speed Monitoring API", version="1.0.0")


def run_service(fn, *args, **kwargs):
    try:
        return fn(*args, **kwargs)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        # Do not return credentials or raw provider details to the browser.
        print(f"API database error: {type(exc).__name__}: {exc}")
        raise HTTPException(status_code=502, detail="Database request failed. Check the server logs and database schema.") from exc


@app.get("/api/health")
@app.get("/health")
def health():
    return {"status": "ok", "service": "speed-monitoring-api"}


@app.get("/api/cameras")
@app.get("/cameras")
def cameras():
    return run_service(services.list_cameras)


@app.post("/api/cameras", status_code=201)
@app.post("/cameras", status_code=201)
def add_camera(camera: CameraCreate):
    return run_service(services.create_camera, camera.model_dump())


@app.get("/api/infractions")
@app.get("/infractions")
def infractions(limit: int = Query(default=1000, ge=1, le=5000), cameraId: str | None = None):
    return run_service(services.list_infractions, limit, cameraId)


@app.get("/api/infractions/{infraction_id}/details")
@app.get("/infractions/{infraction_id}/details")
def infraction_details(infraction_id: str):
    return run_service(services.get_infraction_details, infraction_id)


@app.get("/api/registros")
@app.get("/registros")
def registros(limit: int = Query(default=1000, ge=1, le=5000), cameraId: str | None = None):
    return run_service(services.list_registros, limit, cameraId)


@app.get("/api/reviews/pending-count")
@app.get("/reviews/pending-count")
def pending_count():
    return run_service(services.pending_review_count)


@app.get("/api/statistics")
@app.get("/statistics")
def statistics():
    return run_service(services.statistics)
    import os, base64, json

import os, base64, json

@app.get("/api/debug-db")
def debug_db():
    out = {}
    try:
        key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
        if key.startswith("sb_publishable_"):
            out["keyType"] = "PUBLISHABLE key (wrong)"
        elif key.startswith("sb_secret_"):
            out["keyType"] = "secret key (ok)"
        elif key.count(".") == 2:
            p = key.split(".")[1]
            p += "=" * (-len(p) % 4)
            out["keyType"] = "jwt role=" + str(json.loads(base64.urlsafe_b64decode(p)).get("role"))
        else:
            out["keyType"] = "unknown format" if key else "EMPTY / not set"
        out["supabaseHost"] = os.getenv("SUPABASE_URL", "").split("//")[-1] or "EMPTY / not set"
        sb = services.get_supabase()
        for t, col in [("INFRACOES", "ID_INFRACAO"), ("Cameras", "Camera_ID"), ("REVISOES", "ID_REVISAO")]:
            try:
                out[t] = sb.table(t).select(col, count="exact").limit(1).execute().count
            except Exception as e:
                out[t] = f"error: {type(e).__name__}: {str(e)[:200]}"
    except Exception as e:
        out["fatal"] = f"{type(e).__name__}: {str(e)[:200]}"
    return out"error: {type(e).__name__}"
    return out
