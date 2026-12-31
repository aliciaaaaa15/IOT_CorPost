from pydantic import BaseModel


# --- INPUT SCHEMAS (Request Bodies) ---

# POST /auth/register
class RegisterInput(BaseModel):
    """Schema for user registration request."""
    email: str
    username: str
    password: str


# POST /auth/login
class LoginInput(BaseModel):
    """Schema for user login request."""
    email: str
    password: str

# POST /auth/refresh
class RefreshInput(BaseModel):
    """Schema to refresh access token"""
    refresh_token: str

# POST /auth/forgot-password
class ForgotPasswordInput(BaseModel):
    """Schema to request a password recovery code by email"""
    email: str


# POST /auth/reset-password
class ResetPasswordInput(BaseModel):
    """Schema to set a new password with the code received by email"""
    email: str
    code: str
    new_password: str


# --- OUTPUT SCHEMAS (Response Bodies) ---

# POST /auth/register
class RegisterResponse(BaseModel):
    """Schema for public/safe user id response."""
    id: str


# POST /auth/login
class LoginResponse(BaseModel):
    """Schema for successful login response containing the JWT token"""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


# POST /auth/refresh
class RefreshResponse(BaseModel):
    """Schema to refresh access token"""
    access_token: str
    token_type: str = "bearer"


# POST /auth/forgot-password, POST /auth/reset-password
class MessageResponse(BaseModel):
    """Schema for a plain confirmation message"""
    message: str
