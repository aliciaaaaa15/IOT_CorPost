from datetime import datetime, timedelta, UTC

from jose import jwt

from app.core import config
from app.core.security import create_token, hash_password, verify_password


def decode(token):
    return jwt.decode(token, config.JWT_SECRET, algorithms=[config.JWT_ALGORITHM])


def test_password_hash_roundtrip():
    h = hash_password("Secret123")
    assert h != "Secret123"
    assert verify_password("Secret123", h)
    assert not verify_password("secret123", h)


def test_hash_is_salted():
    assert hash_password("Secret123") != hash_password("Secret123")


def test_token_claims():
    payload = decode(create_token("u1", 5, "refresh", 3))
    assert payload["sub"] == "u1"
    assert payload["type"] == "refresh"
    assert payload["ver"] == 3


def test_token_defaults_to_access_version_0():
    payload = decode(create_token("u1", 5))
    assert payload["type"] == "access"
    assert payload["ver"] == 0


def test_token_expiration():
    payload = decode(create_token("u1", 10))
    exp = datetime.fromtimestamp(payload["exp"], UTC)
    assert timedelta(minutes=9) < exp - datetime.now(UTC) <= timedelta(minutes=10)
