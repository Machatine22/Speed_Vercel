"""Supabase connection. Credentials are read only from server environment variables."""
import os
from dotenv import load_dotenv
from functools import lru_cache
from supabase import Client, create_client

# Loads a local .env during development; Vercel supplies environment variables itself.
load_dotenv()


@lru_cache(maxsize=1)
def get_supabase() -> Client:
    url = os.getenv("SUPABASE_URL", "").strip()
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if not url or not key:
        raise RuntimeError(
            "Database is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
        )
    return create_client(url, key)
