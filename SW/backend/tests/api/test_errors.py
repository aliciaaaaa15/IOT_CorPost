"""Global error envelope: {"error": {"code", "message"}}."""
from tests.helpers import error_code


def test_unknown_route_uses_envelope(client):
    r = client.get("/nope")
    assert r.status_code == 404
    assert error_code(r) == "NOT_FOUND"


def test_method_not_allowed_uses_envelope(client):
    r = client.put("/auth/login")
    assert r.status_code == 405
    assert error_code(r) == "METHOD_NOT_ALLOWED"


def test_schema_validation_error(client):
    r = client.post("/auth/register", json={"email": "a@b.com"})
    assert r.status_code == 422
    body = r.json()["error"]
    assert body["code"] == "VALIDATION_ERROR"
    assert "username" in body["message"]


def test_invalid_json(client):
    r = client.post("/auth/login", content="{bad", headers={"Content-Type": "application/json"})
    assert r.status_code == 422
    assert error_code(r) == "VALIDATION_ERROR"


def test_unhandled_exception_is_generic_500(client, monkeypatch):
    from app.services import auth as auth_service

    def boom(*a, **k):
        raise RuntimeError("secret internals")

    monkeypatch.setattr(auth_service, "login_user", boom)
    r = client.post("/auth/login", json={"email": "a@b.com", "password": "x"})
    assert r.status_code == 500
    assert error_code(r) == "INTERNAL_ERROR"
    assert "secret internals" not in r.text
