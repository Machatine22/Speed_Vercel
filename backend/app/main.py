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


# NOTE: Vercel only routes single-segment paths (/api/xxx) to this catch-all function,
# so the id is passed as a query parameter instead of /infractions/{id}/details.
@app.get("/api/infraction-details")
@app.get("/infraction-details")
def infraction_details(id: str = Query(min_length=1)):
    return run_service(services.get_infraction_details, id)


@app.get("/api/registros")
@app.get("/registros")
def registros():
    return run_service(services.list_registros)


@app.get("/api/reviews/pending-count")
@app.get("/reviews/pending-count")
def pending_count():
    return run_service(services.pending_review_count)


@app.get("/api/statistics")
@app.get("/statistics")
def statistics():
    return run_service(services.statistics)