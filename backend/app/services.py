from typing import Any
from .database import get_supabase


def _rows(response: Any) -> list[dict]:
    return response.data or []


def list_registros() -> list[dict]:
    return _rows(get_supabase().table("INFRACOES").select("*").execute())
