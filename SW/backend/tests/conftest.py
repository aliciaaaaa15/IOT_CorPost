"""Shared fixtures.

The suite runs against an in-memory SQLite database (never the real Postgres),
so it needs no external services. To add tests for a new router:
  - put them in tests/api/test_<router>.py and use the `client` / `auth_headers` fixtures
  - add any reusable factory to tests/helpers.py
"""
import os

# Must be set BEFORE importing the app: app.core.config reads them at import time
# and python-dotenv never overrides variables that already exist.
os.environ["DATABASE_URL"] = "sqlite://"
os.environ["JWT_SECRET"] = "test-secret"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

import app.models  # noqa: F401  (registers every table on Base.metadata)
from app.database import Base, get_db
from app.main import app

from tests import helpers


def _date_trunc(field, value, tz):
    """SQLite stand-in for Postgres date_trunc(field, timestamptz, 'UTC').
    Weeks start on Monday, like Postgres. Returns 'YYYY-MM-DD HH:MM:SS'."""
    from datetime import datetime, timedelta

    if value is None:
        return None
    dt = datetime.fromisoformat(value)
    if field == "hour":
        dt = dt.replace(minute=0, second=0, microsecond=0)
    elif field == "day":
        dt = dt.replace(hour=0, minute=0, second=0, microsecond=0)
    elif field == "week":
        dt = (dt - timedelta(days=dt.weekday())).replace(hour=0, minute=0, second=0, microsecond=0)
    elif field == "month":
        dt = dt.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    else:
        raise ValueError(f"unsupported date_trunc field: {field}")
    return dt.strftime("%Y-%m-%d %H:%M:%S")


@pytest.fixture(autouse=True)
def sqlite_compatible_inserts(monkeypatch):
    """Repositories that use `sqlalchemy.dialects.postgresql.insert` (ON CONFLICT DO NOTHING)
    cannot compile on SQLite. SQLite's insert has the same API, so swap it in for the tests.
    Add the module name here when a new repository does the same."""
    import importlib
    from sqlalchemy.dialects.sqlite import insert as sqlite_insert

    for name in ("app.repositories.reading",):
        module = importlib.import_module(name)
        if hasattr(module, "insert"):
            monkeypatch.setattr(module, "insert", sqlite_insert)


@pytest.fixture()
def engine():
    """Fresh in-memory database per test."""
    eng = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,  # one shared connection, otherwise each session sees an empty DB
    )

    @event.listens_for(eng, "connect")
    def _fk_on(dbapi_conn, _):
        # SQLite ignores FKs by default; needed for ON DELETE CASCADE
        dbapi_conn.execute("PRAGMA foreign_keys=ON")
        # Postgres date_trunc(field, ts, tz) does not exist in SQLite: emulate it (UTC only)
        dbapi_conn.create_function("date_trunc", 3, _date_trunc)

    Base.metadata.create_all(eng)
    yield eng
    eng.dispose()


@pytest.fixture()
def db(engine):
    """A session for tests that need to seed or inspect the database directly."""
    session = sessionmaker(bind=engine, autoflush=False)()
    yield session
    session.close()


@pytest.fixture()
def client(engine):
    """TestClient wired to the test database. raise_server_exceptions=False so the
    500 handler can be asserted instead of the exception bubbling into the test."""
    factory = sessionmaker(bind=engine, autoflush=False)

    def _get_db():
        s = factory()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = _get_db
    with TestClient(app, raise_server_exceptions=False) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture()
def user_data():
    return dict(helpers.DEFAULT_USER)


@pytest.fixture()
def registered_user(client, user_data):
    """A registered user (dict with email/username/password/id)."""
    return helpers.register(client, **user_data)


@pytest.fixture()
def tokens(client, registered_user):
    """{'access_token', 'refresh_token', ...} of the registered user."""
    return helpers.login(client, registered_user["email"], registered_user["password"])


@pytest.fixture()
def auth_headers(tokens):
    return helpers.bearer(tokens["access_token"])


@pytest.fixture()
def device_user(db):
    """A user (seeded in the DB) with a linked device."""
    return helpers.make_user(db, device_id=helpers.VALID_DEVICE_ID)


@pytest.fixture()
def device_headers(device_user):
    return helpers.headers_for(device_user)
