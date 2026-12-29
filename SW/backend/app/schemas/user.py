from pydantic import BaseModel, StrictBool

# --- INPUT SCHEMAS (Request Bodies) ---

# PATCH /me
class UserUpdateInput(BaseModel):
    """Schema for updating the user data. All fields optional (at least one is required)."""
    username: str | None = None
    password: str | None = None
    # required to change the password
    current_password: str | None = None
    # StrictBool: only real JSON booleans are accepted ("yes", 1... are rejected)
    consent: StrictBool | None = None
    premium: StrictBool | None = None


# PUT /me/device
class DeviceDataInput(BaseModel):
    device_id: str


# --- OUTPUT SCHEMAS (Response Bodies) ---

# GET /me
# PUT /me/device
class UserDataResponse(BaseModel):
    """Schema for public/safe user data response"""
    user_id: str
    email: str
    username: str
    premium: bool
    consent: bool
    device_id: str | None = None


# PATCH /me
class UserUpdateResponse(UserDataResponse):
    """User data + fresh tokens. Tokens are only present when the password changed:
    the old ones are invalidated, so the client replaces them and keeps its session."""
    access_token: str | None = None
    refresh_token: str | None = None
