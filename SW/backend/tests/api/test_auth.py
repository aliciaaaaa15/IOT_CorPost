from datetime import datetime, timedelta, UTC

from jose import jwt

from app.core import config
from tests.helpers import DEFAULT_USER, bearer, error_code, login, register


def _encode(payload, secret=None):
    return jwt.encode(payload, secret or config.JWT_SECRET, algorithm=config.JWT_ALGORITHM)


class TestRegister:
    def test_ok(self, client):
        r = client.post("/auth/register", json=DEFAULT_USER)
        assert r.status_code == 201
        assert set(r.json()) == {"id"}  # nothing sensitive is returned

    def test_email_is_normalized(self, client):
        register(client, email="  Ana@Example.COM ")
        assert login(client, "ana@example.com", DEFAULT_USER["password"])

    def test_duplicate_email(self, client, registered_user):
        r = client.post("/auth/register", json={**DEFAULT_USER, "username": "another"})
        assert r.status_code == 409
        assert error_code(r) == "EMAIL_ALREADY_REGISTERED"

    def test_duplicate_email_case_insensitive(self, client, registered_user):
        r = client.post("/auth/register", json={**DEFAULT_USER, "email": "ANA@example.com"})
        assert r.status_code == 409

    def test_defaults_and_hashed_password_in_db(self, client, db, registered_user):
        from app.models.user import User

        user = db.get(User, registered_user["id"])
        assert user.password_hash != DEFAULT_USER["password"]
        assert user.premium is False and user.consent is False and user.device_id is None

    def test_validation_errors(self, client):
        for payload, code in [
            ({**DEFAULT_USER, "email": "not-an-email"}, "EMAIL_INVALID_CHARACTERS"),
            ({**DEFAULT_USER, "username": "a"}, "USERNAME_TOO_SHORT"),
            ({**DEFAULT_USER, "password": "short"}, "PASSWORD_TOO_SHORT"),
        ]:
            r = client.post("/auth/register", json=payload)
            assert r.status_code == 400
            assert error_code(r) == code


class TestLogin:
    def test_ok(self, client, registered_user):
        r = client.post("/auth/login", json={"email": registered_user["email"], "password": registered_user["password"]})
        assert r.status_code == 200
        body = r.json()
        assert body["token_type"] == "bearer"
        access = jwt.decode(body["access_token"], config.JWT_SECRET, [config.JWT_ALGORITHM])
        refresh = jwt.decode(body["refresh_token"], config.JWT_SECRET, [config.JWT_ALGORITHM])
        assert access["type"] == "access" and refresh["type"] == "refresh"

    def test_email_case_and_spaces_ignored(self, client, registered_user):
        assert login(client, "  ANA@example.com ", registered_user["password"])

    def test_wrong_password(self, client, registered_user):
        r = client.post("/auth/login", json={"email": registered_user["email"], "password": "WrongPass1"})
        assert r.status_code == 401
        assert error_code(r) == "INVALID_CREDENTIALS"

    def test_unknown_email_same_error_as_wrong_password(self, client, registered_user):
        r = client.post("/auth/login", json={"email": "ghost@example.com", "password": "Secret123"})
        assert r.status_code == 401
        assert error_code(r) == "INVALID_CREDENTIALS"  # no user enumeration


class TestRefresh:
    def test_ok(self, client, tokens):
        r = client.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
        assert r.status_code == 200
        assert r.json()["token_type"] == "bearer"
        assert client.get("/me", headers=bearer(r.json()["access_token"])).status_code == 200

    def test_access_token_is_not_accepted(self, client, tokens):
        r = client.post("/auth/refresh", json={"refresh_token": tokens["access_token"]})
        assert r.status_code == 401
        assert error_code(r) == "INVALID_TOKEN"

    def test_garbage_token(self, client):
        r = client.post("/auth/refresh", json={"refresh_token": "garbage"})
        assert r.status_code == 401
        assert error_code(r) == "INVALID_TOKEN"

    def test_expired_token(self, client, registered_user):
        expired = _encode({"sub": registered_user["id"], "type": "refresh", "ver": 0,
                           "exp": datetime.now(UTC) - timedelta(minutes=1)})
        assert client.post("/auth/refresh", json={"refresh_token": expired}).status_code == 401

    def test_wrong_signature(self, client, registered_user):
        forged = _encode({"sub": registered_user["id"], "type": "refresh", "ver": 0,
                          "exp": datetime.now(UTC) + timedelta(minutes=5)}, secret="other-secret")
        assert client.post("/auth/refresh", json={"refresh_token": forged}).status_code == 401

    def test_deleted_user(self, client, tokens, auth_headers):
        assert client.delete("/me", headers=auth_headers).status_code == 204
        r = client.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
        assert r.status_code == 401

    def test_revoked_after_password_change(self, client, tokens, auth_headers):
        client.patch("/me", json={"password": "NewSecret456", "current_password": "Secret123"}, headers=auth_headers)
        r = client.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
        assert r.status_code == 401
