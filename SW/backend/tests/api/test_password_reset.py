from datetime import UTC, datetime, timedelta

import pytest

from app.core import config
from app.models.user import User
from tests.helpers import DEFAULT_USER, bearer, error_code, login


@pytest.fixture()
def sent(monkeypatch):
    """Captures the emails the API would send: list of (email, code)."""
    emails = []
    monkeypatch.setattr(
        "app.services.email.send_password_reset_code",
        lambda to_email, username, code, minutes: emails.append((to_email, code)),
    )
    return emails


def _forgot(client, email=DEFAULT_USER["email"]):
    return client.post("/auth/forgot-password", json={"email": email})


def _reset(client, code, new_password="NewSecret456", email=DEFAULT_USER["email"]):
    return client.post(
        "/auth/reset-password",
        json={"email": email, "code": code, "new_password": new_password},
    )


class TestForgotPassword:
    def test_sends_a_code_to_a_registered_email(self, client, registered_user, sent):
        r = _forgot(client)
        assert r.status_code == 202
        assert len(sent) == 1
        email, code = sent[0]
        assert email == registered_user["email"]
        assert len(code) == 6 and code.isdigit()

    def test_same_answer_for_unknown_email_and_no_email_sent(self, client, registered_user, sent):
        known = _forgot(client)
        unknown = _forgot(client, "nobody@example.com")
        assert unknown.status_code == known.status_code == 202
        assert unknown.json() == known.json()
        assert len(sent) == 1  # only the registered one

    def test_invalid_email_format(self, client, sent):
        r = _forgot(client, "not-an-email")
        assert r.status_code == 400
        assert error_code(r) == "EMAIL_INVALID_CHARACTERS"

    def test_code_is_stored_hashed(self, client, db, registered_user, sent):
        _forgot(client)
        user = db.get(User, registered_user["id"])
        assert user.reset_code_hash and sent[0][1] not in user.reset_code_hash

    def test_resend_cooldown(self, client, registered_user, sent):
        _forgot(client)
        _forgot(client)  # right away: no second email
        assert len(sent) == 1

    def test_new_code_after_cooldown_replaces_the_old_one(self, client, db, registered_user, sent):
        _forgot(client)
        user = db.get(User, registered_user["id"])
        user.reset_code_expires_at = datetime.now(UTC) + timedelta(minutes=1)  # issued long ago
        db.commit()
        _forgot(client)
        assert len(sent) == 2
        assert _reset(client, sent[0][1]).status_code == 400  # old code is dead
        assert _reset(client, sent[1][1]).status_code == 200


class TestResetPassword:
    def test_ok_changes_the_password(self, client, registered_user, sent):
        _forgot(client)
        r = _reset(client, sent[0][1])
        assert r.status_code == 200
        assert login(client, registered_user["email"], "NewSecret456")
        old = client.post(
            "/auth/login",
            json={"email": registered_user["email"], "password": registered_user["password"]},
        )
        assert old.status_code == 401

    def test_closes_the_sessions_opened_before(self, client, registered_user, tokens, sent):
        _forgot(client)
        _reset(client, sent[0][1])
        r = client.get("/me", headers=bearer(tokens["access_token"]))
        assert r.status_code == 401
        refresh = client.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
        assert refresh.status_code == 401

    def test_code_can_be_used_only_once(self, client, registered_user, sent):
        _forgot(client)
        assert _reset(client, sent[0][1]).status_code == 200
        again = _reset(client, sent[0][1], new_password="Another789")
        assert again.status_code == 400
        assert error_code(again) == "INVALID_RESET_CODE"

    def test_wrong_code(self, client, registered_user, sent):
        _forgot(client)
        wrong = "000000" if sent[0][1] != "000000" else "111111"
        r = _reset(client, wrong)
        assert r.status_code == 400
        assert error_code(r) == "INVALID_RESET_CODE"

    def test_unknown_email_gets_the_same_error(self, client, registered_user, sent):
        r = _reset(client, "123456", email="nobody@example.com")
        assert r.status_code == 400
        assert error_code(r) == "INVALID_RESET_CODE"

    def test_without_asking_for_a_code_first(self, client, registered_user):
        r = _reset(client, "123456")
        assert r.status_code == 400
        assert error_code(r) == "INVALID_RESET_CODE"

    def test_expired_code(self, client, db, registered_user, sent):
        _forgot(client)
        user = db.get(User, registered_user["id"])
        user.reset_code_expires_at = datetime.now(UTC) - timedelta(seconds=1)
        db.commit()
        r = _reset(client, sent[0][1])
        assert r.status_code == 400
        assert error_code(r) == "INVALID_RESET_CODE"

    def test_blocked_after_too_many_wrong_attempts(self, client, registered_user, sent):
        _forgot(client)
        good = sent[0][1]
        wrong = "000000" if good != "000000" else "111111"
        for _ in range(config.PASSWORD_RESET_MAX_ATTEMPTS):
            assert _reset(client, wrong).status_code == 400
        # even the right code no longer works: a new one is needed
        assert _reset(client, good).status_code == 400

    def test_weak_password_is_rejected_and_the_code_is_kept(self, client, registered_user, sent):
        _forgot(client)
        r = _reset(client, sent[0][1], new_password="short")
        assert r.status_code == 400
        assert error_code(r) == "PASSWORD_TOO_SHORT"
        assert _reset(client, sent[0][1]).status_code == 200

    def test_code_with_spaces_around_is_accepted(self, client, registered_user, sent):
        _forgot(client)
        assert _reset(client, f" {sent[0][1]} ").status_code == 200
