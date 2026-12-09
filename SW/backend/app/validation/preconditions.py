"""Conditions the user must meet before a service can run.

Unlike validators.py (input data), these check the state of the authenticated user.
"""

from app.core.exceptions import (
    ConflictException,
    ConsentRequiredException,
    PremiumRequiredException,
)
from app.core.response_codes import ResponseCode

from app.models.user import User


def validate_device_linked(user: User) -> str:
    """Return the user's device_id, or raise if they have no device linked."""
    if user.device_id is None:
        raise ConflictException(
            ResponseCode.DEVICE_NOT_LINKED,
            "User has no device linked.",
        )
    return user.device_id


def validate_premium(user: User) -> None:
    if not user.premium:
        raise PremiumRequiredException(
            ResponseCode.USER_NOT_PREMIUM,
            "User must be premium.",
        )


def validate_data_consent(user: User) -> None:
    if not user.consent:
        raise ConsentRequiredException(
            ResponseCode.NO_DATA_USAGE_CONSENT,
            "User must accept data usage consent.",
        )
