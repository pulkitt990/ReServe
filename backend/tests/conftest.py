import os
import tempfile
import asyncio
import pytest_asyncio

# Use an isolated temp SQLite database for tests so dev DB & Docker Postgres are never touched
_TEST_DB_FILE = os.path.join(tempfile.gettempdir(), "reserve_pytest.db")
if os.path.exists(_TEST_DB_FILE):
    try:
        os.remove(_TEST_DB_FILE)
    except OSError:
        pass

os.environ.setdefault("DATABASE_URL", f"sqlite+aiosqlite:///{_TEST_DB_FILE}")

from app.core.database import init_db  # noqa: E402
from app.seed import seed  # noqa: E402


@pytest_asyncio.fixture(scope="session", autouse=True)
async def setup_test_database():
    await init_db()
    await seed()
    yield
