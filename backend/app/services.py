from datetime import datetime, timedelta, timezone
from typing import Any
from .database import get_supabase


def _rows(response: Any) -> list[dict]:
    return response.data or []
    
def list_registros() -> list[dict]:
    query = (
        get_supabase()
        .table("INFRACOES")
        .select("*")
    )

    return _rows(query.execute())
