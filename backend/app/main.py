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




@app.get("/api/infractions")
@app.get("/infractions")
def infractions(limit: int = Query(default=1000, ge=1, le=5000), cameraId: str | None = None):
    return run_service(services.list_infractions, limit, cameraId)


@app.get("/api/registros")
@app.get("/registros")
def registros(limit: int = Query(default=1000, ge=1, le=5000), cameraId: str | None = None):
    return run_service(services.list_registros, limit, cameraId)




