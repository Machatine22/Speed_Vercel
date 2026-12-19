"""Database queries for the Speed Monitoring API (Supabase tables with Portuguese names)."""
from typing import Any
from .database import get_supabase


def _rows(response: Any) -> list[dict]:
    return response.data or []


def _num(value: Any) -> float | None:
    try:
        return None if value is None else float(value)
    except (TypeError, ValueError):
        return None


def _camera(row: dict) -> dict:
    return {
        "id": str(row.get("Camera_ID")),
        "name": row.get("NOME") or "",
        "location": row.get("LOCAL_INSTALACAO") or "",
        "speedLimit": _num(row.get("LIMITE_VEL")),
        "active": bool(row.get("ESTADO_ACT")),
        "latitude": _num(row.get("LATITUDE")),
        "longitude": _num(row.get("LONGITUDE")),
    }


def list_cameras() -> list[dict]:
    rows = _rows(get_supabase().table("Cameras").select("*").execute())
    return [_camera(r) for r in rows]


def create_camera(data: dict) -> dict:
    payload = {
        "NOME": data["name"],
        "LOCAL_INSTALACAO": data["location"],
        "LIMITE_VEL": data.get("speedLimit"),
        "ESTADO_ACT": data.get("active", True),
        "LATITUDE": data.get("latitude"),
        "LONGITUDE": data.get("longitude"),
    }
    rows = _rows(get_supabase().table("Cameras").insert(payload).execute())
    if not rows:
        raise RuntimeError("Camera was not created.")
    return _camera(rows[0])


def _latest_review_by_infraction() -> dict[str, str]:
    """Latest review status per infraction. Optional: never breaks the main list."""
    try:
        rows = _rows(
            get_supabase().table("REVISOES").select("ID_INFRACAO,REVISAO,DATA_REVISAO")
            .order("DATA_REVISAO", desc=False).execute()
        )
    except Exception as exc:  # table missing / no permission
        print(f"REVISOES lookup skipped: {type(exc).__name__}: {exc}")
        return {}
    return {str(r["ID_INFRACAO"]): r.get("REVISAO") for r in rows if r.get("ID_INFRACAO")}


def list_infractions(limit: int = 1000, camera_id: str | None = None) -> list[dict]:
    query = get_supabase().table("INFRACOES").select("*").order("DATA_REGISTRO", desc=True).limit(limit)
    if camera_id:
        query = query.eq("Camera_ID", camera_id)
    rows = _rows(query.execute())

    cameras = {c["id"]: c for c in list_cameras()}
    reviews = _latest_review_by_infraction()

    result = []
    for r in rows:
        cam = cameras.get(str(r.get("Camera_ID")), {})
        result.append({
            "id": str(r.get("ID_INFRACAO")),
            "cameraId": str(r.get("Camera_ID")),
            "cameraName": cam.get("name", ""),
            "location": cam.get("location", ""),
            "registeredAt": r.get("DATA_REGISTRO"),
            "speed": _num(r.get("Velocidade")),
            "speedLimit": _num(r.get("Velocidade_Max")) if r.get("Velocidade_Max") is not None else cam.get("speedLimit"),
            "plate": r.get("MATRICULA") or "",
            "autoNumber": r.get("NUM_AUTO"),
            "processed": bool(r.get("ESTADO")),
            "confidence": _num(r.get("INDICE_CONF")),
            "review": reviews.get(str(r.get("ID_INFRACAO"))),
        })
    return result


def list_registros(limit: int = 1000, camera_id: str | None = None) -> list[dict]:
    query = (
        get_supabase().table("INFRACOES")
        .select("ID_INFRACAO,Camera_ID,DATA_REGISTRO,Velocidade,Velocidade_Max,MATRICULA,NUM_AUTO,ESTADO,INDICE_CONF")
        .order("DATA_REGISTRO", desc=True)
        .limit(limit)
    )
    if camera_id:
        query = query.eq("Camera_ID", camera_id)
    return _rows(query.execute())


def get_infraction_details(infraction_id: str) -> dict:
    sb = get_supabase()
    images_rows = _rows(sb.table("IMAGENS").select("ID_IMAGEM,IMAGEM").eq("ID_INFRACAO", infraction_id).execute())
    image_ids = [r["ID_IMAGEM"] for r in images_rows]

    plates: list[dict] = []
    if image_ids:
        for r in _rows(sb.table("MATRICULAS").select("*").in_("ID_IMAGEM", image_ids).execute()):
            status = r.get("REVISAO")
            plates.append({
                "id": r.get("ID_MATRICULA"),
                "plate": r.get("MATRICULA") or "",
                "confidence": _num(r.get("INDICE_CONF")),
                "reviewed": bool(status) and str(status).lower() != "pendente",
            })

    review_rows = _rows(sb.table("REVISOES").select("*").eq("ID_INFRACAO", infraction_id).order("DATA_REVISAO", desc=True).execute())
    users: dict[Any, dict] = {}
    user_ids = list({r["ID_USUARIO"] for r in review_rows if r.get("ID_USUARIO") is not None})
    if user_ids:
        try:  # USUARIOS is optional and not public
            for u in _rows(sb.table("USUARIOS").select("ID_USUARIO,NOME,PERFIL").in_("ID_USUARIO", user_ids).execute()):
                users[u["ID_USUARIO"]] = u
        except Exception as exc:
            print(f"USUARIOS lookup skipped: {type(exc).__name__}: {exc}")

    reviews = [{
        "status": r.get("REVISAO") or "",
        "reviewer": users.get(r.get("ID_USUARIO"), {}).get("NOME"),
        "role": users.get(r.get("ID_USUARIO"), {}).get("PERFIL"),
        "date": r.get("DATA_REVISAO"),
    } for r in review_rows]

    return {"images": [r["IMAGEM"] for r in images_rows if r.get("IMAGEM")], "plates": plates, "reviews": reviews}


def pending_review_count() -> int:
    resp = get_supabase().table("REVISOES").select("ID_REVISAO", count="exact").eq("REVISAO", "pendente").execute()
    return resp.count if resp.count is not None else len(_rows(resp))


def statistics() -> dict:
    infractions = list_infractions(limit=5000)
    cameras = list_cameras()
    speeds = [i["speed"] for i in infractions if i["speed"] is not None]
    critical = warning = 0
    for i in infractions:
        if i["speed"] is None or i["speedLimit"] is None:
            continue
        excess = i["speed"] - i["speedLimit"]
        if excess > 30:
            critical += 1
        elif excess > 10:
            warning += 1
    try:
        pending = pending_review_count()
    except Exception as exc:
        print(f"pending count skipped: {type(exc).__name__}: {exc}")
        pending = 0
    return {
        "infractionCount": len(infractions),
        "criticalViolations": critical,
        "warningViolations": warning,
        "maxSpeed": max(speeds) if speeds else 0,
        "avgSpeed": round(sum(speeds) / len(speeds), 1) if speeds else 0,
        "cameraCount": len(cameras),
        "activeCameras": sum(1 for c in cameras if c["active"]),
        "pendingReviews": pending,
    }
