import os
import secrets
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    PROJECT_NAME: str = "ReServe AI Food Rescue"
    VERSION: str = "1.1.0"
    API_V1_STR: str = "/api/v1"
    DEBUG: bool = True

    # Defaults to local file SQLite when DATABASE_URL is omitted (e.g. local dev / pytest),
    # while Docker / production sets DATABASE_URL=postgresql+asyncpg://...
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "sqlite+aiosqlite:///./reserve_local.db",
    )

    SECRET_KEY: str = os.getenv("SECRET_KEY", "reserve-dev-jwt-secret-change-in-prod-2026")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24

    ALLOW_DEMO_AUTH: bool = os.getenv("ALLOW_DEMO_AUTH", "true").lower() == "true"

    model_config = {"extra": "ignore"}


settings = Settings()
