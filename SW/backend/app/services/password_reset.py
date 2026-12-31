import hashlib
import hmac
import secrets
from datetime import UTC, datetime, timedelta

from fastapi import BackgroundTasks
from sqlalchemy.orm import Session

from app.core import config
from app.core.exceptions import ValidationException
from app.core.response_codes import ResponseCode
from app.core.security import hash_password
from app.models.user import User
from app.repositories import user as user_repository
from app.schemas.auth import ForgotPasswordInput, ResetPasswordInput
from app.services import email as email_service
from app.validation.validators import validate_email, validate_password

# Same answer whether the email exists or not, so nobody can find out who is registered
FORGOT_MESSAGE = "If the email is registered, a recovery code has been sent."


def _hash_code(user_id: str, code: str) -> str:
    """HMAC of the code: the database never stores the code itself."""
    return hmac.new(
        config.JWT_SECRET.encode(), f"{user_id}:{code}".encode(), hashlib.sha256
    ).hexdigest()


def _aware(moment: datetime) -> datetime:
    # SQLite (tests) returns naive datetimes; Postgres returns them with timezone
    return moment if moment.tzinfo else moment.replace(tzinfo=UTC)


def _clear_code(user: User) -> None:
    user.reset_code_hash = None
    user.reset_code_expires_at = None
    user.reset_attempts = 0


def _can_send_new_code(user: User, now: datetime) -> bool:
    """At most one email per RESEND_SECONDS for the same account."""
    if user.reset_code_expires_at is None:
        return True
    issued_at = _aware(user.reset_code_expires_at) - timedelta(
        minutes=config.PASSWORD_RESET_CODE_MINUTES
    )
    return now - issued_at >= timedelta(seconds=config.PASSWORD_RESET_RESEND_SECONDS)


def request_password_reset(
    db: Session,
    data: ForgotPasswordInput,
    background_tasks: BackgroundTasks,
) -> dict:
    email = validate_email(data.email)
    user = user_repository.get_by_email(db, email)
    now = datetime.now(UTC)

    if user is not None and _can_send_new_code(user, now):
        code = f"{secrets.randbelow(1_000_000):06d}"
        user.reset_code_hash = _hash_code(user.id, code)
        user.reset_code_expires_at = now + timedelta(minutes=config.PASSWORD_RESET_CODE_MINUTES)
        user.reset_attempts = 0
        user_repository.update(db, user)

        background_tasks.add_task(
            email_service.send_password_reset_code,
            user.email,
            user.username,
            code,
            config.PASSWORD_RESET_CODE_MINUTES,
        )

    return {"message": FORGOT_MESSAGE}


def _invalid_code() -> ValidationException:
    return ValidationException(
        code=ResponseCode.INVALID_RESET_CODE,
        message="Invalid or expired code.",
    )


def reset_password(db: Session, data: ResetPasswordInput) -> dict:
    email = validate_email(data.email)
    new_password = validate_password(data.new_password)

    user = user_repository.get_by_email(db, email)
    if user is None:
        raise _invalid_code()

    now = datetime.now(UTC)
    if (
        user.reset_code_hash is None
        or user.reset_code_expires_at is None
        or now > _aware(user.reset_code_expires_at)
        or user.reset_attempts >= config.PASSWORD_RESET_MAX_ATTEMPTS
    ):
        raise _invalid_code()

    if not hmac.compare_digest(user.reset_code_hash, _hash_code(user.id, data.code.strip())):
        user.reset_attempts += 1
        if user.reset_attempts >= config.PASSWORD_RESET_MAX_ATTEMPTS:
            _clear_code(user)  # too many tries: the user has to ask for a new code
        user_repository.update(db, user)
        raise _invalid_code()

    user.password_hash = hash_password(new_password)
    user.token_version += 1  # every session opened before is closed
    _clear_code(user)  # the code can only be used once
    user_repository.update(db, user)

    return {"message": "Password updated."}
