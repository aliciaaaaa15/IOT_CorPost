"""Plain helper functions (not fixtures) reusable from any test module."""
import uuid
from datetime import datetime, timedelta, timezone

from jose import jwt

DEFAULT_USER = {
    "email": "ana@example.com",
    "username": "ana_23",
    "password": "Secret123",
}

VALID_DEVICE_ID = "0123456789ABCDEF"
OTHER_DEVICE_ID = "FEDCBA9876543210"


def register(client, **overrides):
    """Register through the API. Returns the payload sent plus the new `id`."""
    payload = {**DEFAULT_USER, **overrides}
    r = client.post("/auth/register", json=payload)
    assert r.status_code == 201, r.text
    return {**payload, "id": r.json()["id"]}


def login(client, email, password):
    r = client.post("/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    return r.json()


def bearer(token):
    return {"Authorization": f"Bearer {token}"}


def make_user_headers(client, email="other@example.com", username="other_user", password="Secret123"):
    """Register + login another user; returns (user_dict, auth_headers)."""
    user = register(client, email=email, username=username, password=password)
    return user, bearer(login(client, email, password)["access_token"])


def add_reading(db, device_id, ts=None, **overrides):
    """Insert a Reading row straight into the database."""
    from app.models.reading import Reading

    values = dict(
        device_id=device_id,
        timestamp=ts or datetime.now(timezone.utc),
        acc_x=0, acc_y=0, acc_z=1000,
        gyro_x=0, gyro_y=0, gyro_z=0,
        angle_deg=0.0, status=0,
    )
    values.update(overrides)
    row = Reading(**values)
    db.add(row)
    db.commit()
    return row


def error_code(response):
    """Code of the {"error": {"code", "message"}} envelope."""
    return response.json()["error"]["code"]


# ---- DB-seeded users and readings (no dependency on the /auth endpoints) ----

def make_user(db, email="ana@example.com", username="ana_23", device_id=None):
    """Insert a User straight into the DB. The password is irrelevant (use `token_for`)."""
    from app.models.user import User

    user = User(
        id=str(uuid.uuid4()), email=email, username=username,
        password_hash="x", premium=False, consent=False, device_id=device_id,
    )
    db.add(user)
    db.commit()
    return user


def token_for(user, token_type="access", minutes=15):
    """Signed JWT for `user`, built without the auth service."""
    from app.core import config

    return jwt.encode(
        {"sub": user.id, "type": token_type, "ver": getattr(user, "token_version", 0),
         "exp": datetime.now(timezone.utc) + timedelta(minutes=minutes)},
        config.JWT_SECRET, algorithm=config.JWT_ALGORITHM,
    )


def headers_for(user, **kw):
    return bearer(token_for(user, **kw))


def add_readings(db, device_id, timestamps, **overrides):
    """Bulk insert one Reading per timestamp (datetime or epoch int)."""
    from app.models.reading import Reading

    rows = []
    for ts in timestamps:
        if isinstance(ts, int):
            ts = datetime.fromtimestamp(ts, tz=timezone.utc)
        values = dict(acc_x=0, acc_y=0, acc_z=1000, gyro_x=0, gyro_y=0, gyro_z=0,
                      angle_deg=0.0, status=0)
        values.update(overrides)
        rows.append(Reading(device_id=device_id, timestamp=ts, **values))
    db.add_all(rows)
    db.commit()


def reading_payload(ts=None, **overrides):
    """A valid HWCompletePayload dict (what the firmware sends)."""
    payload = dict(
        timestamp=ts if ts is not None else int(datetime.now(timezone.utc).timestamp()) - 60,
        acc_x=10, acc_y=-20, acc_z=1000,
        gyro_x=1, gyro_y=-1, gyro_z=0,
        angle_deg=45.5, status=0,
    )
    payload.update(overrides)
    return payload
