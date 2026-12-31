"""Endpoints under /me."""
from datetime import date, datetime, timedelta, UTC

import pytest
from jose import jwt

from app.core import config
from app.models.reading import Reading
from app.models.user import User
from app.models.report import WeeklyReport
from tests.helpers import (
    OTHER_DEVICE_ID, VALID_DEVICE_ID, add_reading, bearer, error_code, login, make_user_headers,
)


def add_report(db, user_id):
    db.add(WeeklyReport(
        user_id=user_id, status="ready",
        week_start=date(2026, 1, 5), week_end=date(2026, 1, 11),
        created_at=datetime.now(UTC),
    ))
    db.commit()


class TestAuthRequired:
    @pytest.mark.parametrize("method,path,body", [
        ("get", "/me", None),
        ("patch", "/me", {"consent": True}),
        ("put", "/me/device", {"device_id": VALID_DEVICE_ID}),
        ("delete", "/me", None),
        ("delete", "/me/data", None),
        ("delete", "/me/device", None),
    ])
    def test_missing_token(self, client, method, path, body):
        kwargs = {"json": body} if body is not None else {}
        r = getattr(client, method)(path, **kwargs)
        assert r.status_code == 401
        assert error_code(r) == "INVALID_TOKEN"

    def test_garbage_token(self, client):
        r = client.get("/me", headers=bearer("garbage"))
        assert r.status_code == 401
        assert error_code(r) == "INVALID_TOKEN"

    def test_refresh_token_not_valid_as_access(self, client, tokens):
        assert client.get("/me", headers=bearer(tokens["refresh_token"])).status_code == 401

    def test_expired_access_token(self, client, registered_user):
        expired = jwt.encode(
            {"sub": registered_user["id"], "type": "access", "ver": 0,
             "exp": datetime.now(UTC) - timedelta(minutes=1)},
            config.JWT_SECRET, algorithm=config.JWT_ALGORITHM,
        )
        assert client.get("/me", headers=bearer(expired)).status_code == 401


class TestGetProfile:
    def test_ok(self, client, registered_user, auth_headers):
        r = client.get("/me", headers=auth_headers)
        assert r.status_code == 200
        assert r.json() == {
            "user_id": registered_user["id"],
            "email": registered_user["email"],
            "username": registered_user["username"],
            "premium": False,
            "consent": False,
            "device_id": None,
        }

    def test_never_leaks_secrets(self, client, auth_headers):
        body = client.get("/me", headers=auth_headers).text
        assert "password" not in body and "token_version" not in body


class TestUpdateProfile:
    def test_username(self, client, auth_headers):
        r = client.patch("/me", json={"username": "new_name"}, headers=auth_headers)
        assert r.status_code == 200
        assert r.json()["username"] == "new_name"
        assert r.json()["access_token"] is None  # tokens only on password change

    def test_flags(self, client, auth_headers):
        r = client.patch("/me", json={"consent": True, "premium": True}, headers=auth_headers)
        assert r.json()["consent"] is True and r.json()["premium"] is True
        assert client.get("/me", headers=auth_headers).json()["premium"] is True

    def test_false_is_a_real_value(self, client, auth_headers):
        client.patch("/me", json={"consent": True}, headers=auth_headers)
        r = client.patch("/me", json={"consent": False}, headers=auth_headers)
        assert r.status_code == 200 and r.json()["consent"] is False

    def test_empty_body(self, client, auth_headers):
        r = client.patch("/me", json={}, headers=auth_headers)
        assert r.status_code == 400
        assert error_code(r) == "NO_DATA_PROVIDED"

    def test_only_nulls_is_empty(self, client, auth_headers):
        r = client.patch("/me", json={"username": None}, headers=auth_headers)
        assert error_code(r) == "NO_DATA_PROVIDED"

    @pytest.mark.parametrize("value", ["yes", 1, "true"])
    def test_flags_are_strict(self, client, auth_headers, value):
        r = client.patch("/me", json={"consent": value}, headers=auth_headers)
        assert r.status_code == 422
        assert error_code(r) == "VALIDATION_ERROR"

    def test_invalid_username(self, client, auth_headers):
        r = client.patch("/me", json={"username": "x"}, headers=auth_headers)
        assert error_code(r) == "USERNAME_TOO_SHORT"

    def test_invalid_password(self, client, auth_headers):
        r = client.patch("/me", json={"password": "short", "current_password": "Secret123"}, headers=auth_headers)
        assert error_code(r) == "PASSWORD_TOO_SHORT"

    def test_device_id_cannot_be_set_here(self, client, auth_headers):
        """device_id is not part of UserUpdateInput: it must go through PUT /me/device."""
        r = client.patch("/me", json={"device_id": VALID_DEVICE_ID}, headers=auth_headers)
        assert error_code(r) == "NO_DATA_PROVIDED"
        assert client.get("/me", headers=auth_headers).json()["device_id"] is None

    @pytest.mark.parametrize("extra, code", [
        ({}, "CURRENT_PASSWORD_REQUIRED"),
        ({"current_password": ""}, "CURRENT_PASSWORD_REQUIRED"),
        ({"current_password": "WrongPass1"}, "CURRENT_PASSWORD_INCORRECT"),
    ])
    def test_password_change_needs_current_password(self, client, registered_user, auth_headers, extra, code):
        r = client.patch("/me", json={"password": "NewSecret456", "username": "Other", **extra}, headers=auth_headers)
        assert r.status_code == 400
        assert error_code(r) == code
        # nothing changed: same username, old password still works
        assert client.get("/me", headers=auth_headers).json()["username"] != "Other"
        assert login(client, registered_user["email"], registered_user["password"])

    def test_current_password_alone_is_not_an_update(self, client, auth_headers):
        r = client.patch("/me", json={"current_password": "Secret123"}, headers=auth_headers)
        assert error_code(r) == "NO_DATA_PROVIDED"

    def test_password_change(self, client, registered_user, auth_headers):
        r = client.patch(
            "/me",
            json={"password": "NewSecret456", "current_password": registered_user["password"]},
            headers=auth_headers,
        )
        assert r.status_code == 200
        body = r.json()
        # fresh tokens so the caller keeps the session
        assert client.get("/me", headers=bearer(body["access_token"])).status_code == 200
        assert body["refresh_token"]
        # old access token and old password are dead, the new password works
        assert client.get("/me", headers=auth_headers).status_code == 401
        old = client.post("/auth/login", json={"email": registered_user["email"], "password": registered_user["password"]})
        assert old.status_code == 401
        assert login(client, registered_user["email"], "NewSecret456")


class TestLinkDevice:
    def test_ok_and_normalizes(self, client, auth_headers):
        r = client.put("/me/device", json={"device_id": VALID_DEVICE_ID.lower()}, headers=auth_headers)
        assert r.status_code == 200
        assert r.json()["device_id"] == VALID_DEVICE_ID
        assert client.get("/me", headers=auth_headers).json()["device_id"] == VALID_DEVICE_ID

    def test_invalid_id(self, client, auth_headers):
        r = client.put("/me/device", json={"device_id": "xyz"}, headers=auth_headers)
        assert r.status_code == 400
        assert error_code(r) == "DEVICE_ID_TOO_SHORT"

    def test_missing_field(self, client, auth_headers):
        assert client.put("/me/device", json={}, headers=auth_headers).status_code == 422

    def test_already_owned_by_another_user(self, client, auth_headers):
        client.put("/me/device", json={"device_id": VALID_DEVICE_ID}, headers=auth_headers)
        _, other = make_user_headers(client)
        r = client.put("/me/device", json={"device_id": VALID_DEVICE_ID}, headers=other)
        assert r.status_code == 409
        assert error_code(r) == "DEVICE_ALREADY_REGISTERED"

    def test_relinking_same_device_is_ok(self, client, auth_headers):
        client.put("/me/device", json={"device_id": VALID_DEVICE_ID}, headers=auth_headers)
        r = client.put("/me/device", json={"device_id": VALID_DEVICE_ID}, headers=auth_headers)
        assert r.status_code == 200

    def test_rejected_link_keeps_previous_device(self, client, auth_headers):
        """A 409 must not leave the user pointing at the device that was rejected."""
        client.put("/me/device", json={"device_id": VALID_DEVICE_ID}, headers=auth_headers)
        _, other = make_user_headers(client)
        client.put("/me/device", json={"device_id": OTHER_DEVICE_ID}, headers=other)
        r = client.put("/me/device", json={"device_id": OTHER_DEVICE_ID}, headers=auth_headers)
        assert r.status_code == 409
        assert client.get("/me", headers=auth_headers).json()["device_id"] == VALID_DEVICE_ID

    def test_changing_device_purges_readings_of_the_old_one(self, client, db, auth_headers):
        client.put("/me/device", json={"device_id": VALID_DEVICE_ID}, headers=auth_headers)
        add_reading(db, VALID_DEVICE_ID)
        client.put("/me/device", json={"device_id": OTHER_DEVICE_ID}, headers=auth_headers)
        db.expire_all()
        assert db.query(Reading).filter_by(device_id=VALID_DEVICE_ID).count() == 0

    def test_relinking_same_device_keeps_readings(self, client, db, auth_headers):
        client.put("/me/device", json={"device_id": VALID_DEVICE_ID}, headers=auth_headers)
        add_reading(db, VALID_DEVICE_ID)
        client.put("/me/device", json={"device_id": VALID_DEVICE_ID}, headers=auth_headers)
        assert db.query(Reading).filter_by(device_id=VALID_DEVICE_ID).count() == 1

    def test_rejected_link_keeps_old_device_readings(self, client, db, auth_headers):
        client.put("/me/device", json={"device_id": VALID_DEVICE_ID}, headers=auth_headers)
        add_reading(db, VALID_DEVICE_ID)
        _, other = make_user_headers(client)
        client.put("/me/device", json={"device_id": OTHER_DEVICE_ID}, headers=other)
        assert client.put("/me/device", json={"device_id": OTHER_DEVICE_ID}, headers=auth_headers).status_code == 409
        db.expire_all()
        assert db.query(Reading).filter_by(device_id=VALID_DEVICE_ID).count() == 1


class TestUnlinkDevice:
    def test_ok_and_deletes_only_own_readings(self, client, db, auth_headers):
        client.put("/me/device", json={"device_id": VALID_DEVICE_ID}, headers=auth_headers)
        add_reading(db, VALID_DEVICE_ID)
        add_reading(db, OTHER_DEVICE_ID)  # someone else's, must survive

        r = client.delete("/me/device", headers=auth_headers)
        assert r.status_code == 204
        assert client.get("/me", headers=auth_headers).json()["device_id"] is None
        db.expire_all()
        assert db.query(Reading).filter_by(device_id=VALID_DEVICE_ID).count() == 0
        assert db.query(Reading).filter_by(device_id=OTHER_DEVICE_ID).count() == 1

    def test_without_device_is_ok(self, client, auth_headers):
        assert client.delete("/me/device", headers=auth_headers).status_code == 204


class TestDeleteMyData:
    def test_removes_readings_and_reports_but_keeps_account_and_device(self, client, db, registered_user, auth_headers):
        client.put("/me/device", json={"device_id": VALID_DEVICE_ID}, headers=auth_headers)
        add_reading(db, VALID_DEVICE_ID)
        add_report(db, registered_user["id"])

        assert client.delete("/me/data", headers=auth_headers).status_code == 204

        db.expire_all()
        assert db.query(Reading).count() == 0
        assert db.query(WeeklyReport).count() == 0
        assert client.get("/me", headers=auth_headers).json()["device_id"] == VALID_DEVICE_ID

    def test_without_device_is_ok(self, client, auth_headers):
        assert client.delete("/me/data", headers=auth_headers).status_code == 204


class TestDeleteAccount:
    def test_removes_user_readings_and_reports(self, client, db, registered_user, auth_headers):
        client.put("/me/device", json={"device_id": VALID_DEVICE_ID}, headers=auth_headers)
        add_reading(db, VALID_DEVICE_ID)
        add_report(db, registered_user["id"])

        assert client.delete("/me", headers=auth_headers).status_code == 204

        db.expire_all()
        assert db.get(User, registered_user["id"]) is None
        assert db.query(Reading).count() == 0
        assert db.query(WeeklyReport).count() == 0

    def test_token_no_longer_valid(self, client, auth_headers):
        client.delete("/me", headers=auth_headers)
        assert client.get("/me", headers=auth_headers).status_code == 401

    def test_cannot_login_again(self, client, registered_user, auth_headers):
        client.delete("/me", headers=auth_headers)
        r = client.post("/auth/login", json={"email": registered_user["email"], "password": registered_user["password"]})
        assert r.status_code == 401

    def test_other_users_untouched(self, client, auth_headers):
        _, other = make_user_headers(client)
        client.delete("/me", headers=auth_headers)
        assert client.get("/me", headers=other).status_code == 200
