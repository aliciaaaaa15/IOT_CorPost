"""Plain helper functions (not fixtures) reusable from any test module."""
from datetime import datetime, timezone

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
        angle=0.0, status=0,
    )
    values.update(overrides)
    row = Reading(**values)
    db.add(row)
    db.commit()
    return row


def error_code(response):
    """Code of the {"error": {"code", "message"}} envelope."""
    return response.json()["error"]["code"]
