import os
from typing import Optional
from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    PROJECT_NAME: str = "ReServe AI Food Rescue"
    VERSION: str = "1.1.0"
    API_V1_STR: str = "/api/v1"
    DEBUG: bool = True

    # Defaults to local file SQLite when DATABASE_URL is omitted (e.g. local dev / pytest),
    # while Docker / Render production sets DATABASE_URL=postgres://... or postgresql://...
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "sqlite+aiosqlite:///./reserve_local.db",
    )
    SYNC_DATABASE_URL: str = os.getenv(
        "SYNC_DATABASE_URL",
        "sqlite:///./reserve_local.db",
    )

    SECRET_KEY: str = os.getenv("SECRET_KEY", "reserve-dev-jwt-secret-change-in-prod-2026")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24

    ALLOW_DEMO_AUTH: bool = os.getenv("ALLOW_DEMO_AUTH", "true").lower() == "true"

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def assemble_db_connection(cls, v: Optional[str]) -> str:
        if isinstance(v, str):
            if v.startswith("postgres://"):
                return v.replace("postgres://", "postgresql+asyncpg://", 1)
            if v.startswith("postgresql://") and not v.startswith("postgresql+asyncpg://"):
                return v.replace("postgresql://", "postgresql+asyncpg://", 1)
        return v

    @field_validator("SYNC_DATABASE_URL", mode="before")
    @classmethod
    def assemble_sync_db_connection(cls, v: Optional[str]) -> str:
        if isinstance(v, str):
            if v.startswith("postgres://"):
                return v.replace("postgres://", "postgresql+psycopg2://", 1)
            if v.startswith("postgresql://") and not v.startswith("postgresql+psycopg2://"):
                return v.replace("postgresql://", "postgresql+psycopg2://", 1)
            if v.startswith("postgresql+asyncpg://"):
                return v.replace("postgresql+asyncpg://", "postgresql+psycopg2://", 1)
        return v

    @model_validator(mode="after")
    def sync_urls_if_needed(self):
        if "SYNC_DATABASE_URL" not in os.environ:
            if self.DATABASE_URL.startswith("postgresql+asyncpg://"):
                self.SYNC_DATABASE_URL = self.DATABASE_URL.replace(
                    "postgresql+asyncpg://", "postgresql+psycopg2://", 1
                )
            elif self.DATABASE_URL.startswith("sqlite+aiosqlite://"):
                self.SYNC_DATABASE_URL = self.DATABASE_URL.replace(
                    "sqlite+aiosqlite://", "sqlite://", 1
                )
        return self

    model_config = {"extra": "ignore"}


settings = Settings()
