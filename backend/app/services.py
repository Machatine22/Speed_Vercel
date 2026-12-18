from datetime import datetime, timedelta, timezone
from typing import Any
from .database import get_supabase


def _rows(response: Any) -> list[dict]:
    return response.data or []
    
def list_registros() -> list[dict]:

    columns = (
        "ID_INFRACAO,Camera_ID,DATA_REGISTRO,Velocidade,"
        "Velocidade_Max,MATRICULA,NUM_AUTO,ESTADO,INDICE_CONF"
    )

    query = (
        get_supabase()
        .table("INFRACOES")
        .select(columns)
    )

    return _rows(query.execute())
