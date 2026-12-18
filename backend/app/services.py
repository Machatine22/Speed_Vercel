from datetime import datetime, timedelta, timezone
from typing import Any
from .database import get_supabase


def _rows(response: Any) -> list[dict]:
    return response.data or []


def list_cameras() -> list[dict]:
    rows = _rows(get_supabase().table("Cameras").select("*").order("NOME").execute())
    return [
        {
            "id": r.get("Camera_ID"),
            "name": r.get("NOME") or "",
            "location": r.get("LOCAL_INSTALACAO") or "",
            "speedLimit": r.get("LIMITE_VEL"),
            "active": bool(r.get("ESTADO_ACT")),
            "latitude": r.get("LATITUDE"),
            "longitude": r.get("LONGITUDE"),
        }
        for r in rows
    ]


def create_camera(payload: dict) -> dict:
    row = {
        "NOME": payload["name"],
        "LOCAL_INSTALACAO": payload["location"],
        "LIMITE_VEL": payload.get("speedLimit"),
        "ESTADO_ACT": payload.get("active", True),
        "LATITUDE": payload.get("latitude"),
        "LONGITUDE": payload.get("longitude"),
    }
    result = _rows(get_supabase().table("Cameras").insert(row).select("*").execute())
    if not result:
        raise RuntimeError("The database did not return the created camera.")
    r = result[0]
    return {
        "id": r.get("Camera_ID"), "name": r.get("NOME") or "",
        "location": r.get("LOCAL_INSTALACAO") or "", "speedLimit": r.get("LIMITE_VEL"),
        "active": bool(r.get("ESTADO_ACT")), "latitude": r.get("LATITUDE"),
        "longitude": r.get("LONGITUDE"),
    }


def _review_statuses() -> dict[str, str]:
    rows = _rows(
        get_supabase().table("REVISOES").select("ID_INFRACAO,REVISAO,DATA_REVISAO")
        .order("DATA_REVISAO", desc=True).limit(5000).execute()
    )
    statuses: dict[str, str] = {}
    for row in rows:
        statuses.setdefault(row["ID_INFRACAO"], row["REVISAO"])
    return statuses


def list_infractions(limit: int = 1000, camera_id: str | None = None) -> list[dict]:
    query = get_supabase().table("INFRACOES").select("*").order("DATA_REGISTRO", desc=True).limit(limit)
    if camera_id:
        query = query.eq("Camera_ID", camera_id)
    rows = _rows(query.execute())
    cameras = {c["id"]: c for c in list_cameras()}
    reviews = _review_statuses()
    result = []
    for r in rows:
        cam = cameras.get(r.get("Camera_ID"), {})
        result.append({
            "id": r.get("ID_INFRACAO"), "cameraId": r.get("Camera_ID"),
            "cameraName": cam.get("name", ""), "location": cam.get("location", ""),
            "registeredAt": r.get("DATA_REGISTRO"), "speed": r.get("Velocidade"),
            "speedLimit": r.get("Velocidade_Max") if r.get("Velocidade_Max") is not None else cam.get("speedLimit"),
            "plate": r.get("MATRICULA") or "", "autoNumber": r.get("NUM_AUTO"),
            "processed": bool(r.get("ESTADO")), "confidence": r.get("INDICE_CONF"),
            "review": reviews.get(r.get("ID_INFRACAO")),
        })
    return result



def list_registros(limit: int = 1000, camera_id: str | None = None) -> list[dict]:
    """Return only the columns that exist in the INFRACOES table."""
    columns = (
        "ID_INFRACAO,Camera_ID,DATA_REGISTRO,Velocidade,"
        "Velocidade_Max,MATRICULA,NUM_AUTO,ESTADO,INDICE_CONF"
    )
    query = (
        get_supabase().table("INFRACOES").select(columns)
        .order("DATA_REGISTRO", desc=True).limit(limit)
    )
    if camera_id:
        query = query.eq("Camera_ID", camera_id)
    return _rows(query.execute())

def infraction_details(infraction_id: str) -> dict:
    client = get_supabase()
    images = _rows(client.table("IMAGENS").select("*").eq("ID_INFRACAO", infraction_id).execute())
    reviews = _rows(
        client.table("REVISOES").select("*").eq("ID_INFRACAO", infraction_id)
        .order("DATA_REVISAO", desc=True).execute()
    )
    plates = []
    image_ids = [i.get("ID_IMAGEM") for i in images if i.get("ID_IMAGEM")]
    if image_ids:
        plates = _rows(client.table("MATRICULAS").select("*").in_("ID_IMAGEM", image_ids).execute())
    user_ids = list({r.get("ID_USUARIO") for r in reviews if r.get("ID_USUARIO")})
    users: dict[str, dict] = {}
    if user_ids:
        try:
            user_rows = _rows(client.table("USUARIOS").select("*").in_("ID_USUARIO", user_ids).execute())
            users = {u["ID_USUARIO"]: u for u in user_rows}
        except Exception:
            # USUARIOS may intentionally be inaccessible to the application.
            users = {}
    return {
        "images": [i.get("IMAGEM") for i in images if i.get("IMAGEM")],
        "plates": [{"id": p.get("ID_MATRICULA"), "plate": p.get("MATRICULA") or "",
                    "confidence": p.get("INDICE_CONF"), "reviewed": bool(p.get("REVISAO"))} for p in plates],
        "reviews": [{"status": r.get("REVISAO"),
                     "reviewer": (users.get(r.get("ID_USUARIO"), {}).get("NOME")
                                  or users.get(r.get("ID_USUARIO"), {}).get("EMAIL")),
                     "role": users.get(r.get("ID_USUARIO"), {}).get("PERFIL"),
                     "date": r.get("DATA_REVISAO")} for r in reviews],
    }


def pending_review_count() -> int:
    result = get_supabase().table("REVISOES").select("*", count="exact", head=True).ilike("REVISAO", "pendente").execute()
    return result.count or 0


def _severity(speed: float | None, limit: float | None) -> str | None:
    if speed is None or limit is None:
        return None
    excess = speed - limit
    if excess > 30:
        return "critica"
    if excess > 10:
        return "aviso"
    return "leve"


def statistics() -> dict:
    cameras = list_cameras()
    infractions = list_infractions(limit=2000)
    since = datetime.now(timezone.utc) - timedelta(hours=24)
    dated = []
    has_full_dates = False
    for item in infractions:
        raw = item.get("registeredAt")
        try:
            parsed = datetime.fromisoformat(raw.replace("Z", "+00:00")) if raw else None
            if parsed:
                has_full_dates = True
            if parsed and parsed.tzinfo is None:
                parsed = parsed.replace(tzinfo=timezone.utc)
            if parsed and parsed >= since:
                dated.append(item)
        except (ValueError, TypeError, AttributeError):
            continue
    recent = dated if has_full_dates else infractions
    speeds = [i["speed"] for i in recent if i.get("speed") is not None]
    return {
        "infractionCount": len(recent),
        "criticalViolations": sum(_severity(i.get("speed"), i.get("speedLimit")) == "critica" for i in recent),
        "warningViolations": sum(_severity(i.get("speed"), i.get("speedLimit")) == "aviso" for i in recent),
        "maxSpeed": max(speeds, default=0),
        "avgSpeed": sum(speeds) / len(speeds) if speeds else 0,
        "cameraCount": len(cameras), "activeCameras": sum(c["active"] for c in cameras),
        "pendingReviews": pending_review_count(),
    }
