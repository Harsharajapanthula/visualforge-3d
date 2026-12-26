"""Pytest fixtures for isolated SQLite test database and FastAPI TestClient."""

import os
import tempfile
import pytest
from fastapi.testclient import TestClient

# Force test database before importing app
_TEMP_DB = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_TEMP_DB.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_TEMP_DB.name}"
os.environ["AI_PROVIDER"] = "mock"
os.environ["UPLOAD_DIR"] = tempfile.mkdtemp(prefix="vf3d_uploads_")

from app.main import app, seed_initial_data  # noqa: E402
from app.database import init_db  # noqa: E402


@pytest.fixture(scope="session")
def client() -> TestClient:
    init_db()
    seed_initial_data()
    with TestClient(app) as c:
        yield c
