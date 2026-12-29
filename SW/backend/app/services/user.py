from sqlalchemy.orm import Session

from app.core import config
from app.core.exceptions import ValidationException
from app.core.response_codes import ResponseCode
from app.core.security import hash_password, verify_password, create_token

from app.repositories import user as user_repository

from app.validation.validators import (
    validate_username,
    validate_password,
    validate_device_id,
)

from app.schemas.user import UserUpdateInput, DeviceDataInput

from app.models.user import User


def get_profile(current_user: User):
    return {
        "user_id": current_user.id,
        "email": current_user.email,
        "username": current_user.username,
        "premium": current_user.premium,
        "consent": current_user.consent,
        "device_id": current_user.device_id,
    }


def update_profile(
    db: Session,
    current_user: User,
    data: UserUpdateInput,
):
    # only the fields sent with a value (a null is treated as "not sent")
    fields = data.model_dump(exclude_none=True)
    # not an update by itself: it only authorizes a password change
    current_password = fields.pop("current_password", None)

    # validate there is at least one element to update
    if not fields:
        raise ValidationException(
            code=ResponseCode.NO_DATA_PROVIDED,
            message="No user data to update was provided."
        )

    # checked before touching the user, so a rejected request changes nothing
    if "password" in fields:
        # 400 and not 401: the session is valid, so the client must not try to refresh it
        if not current_password:
            raise ValidationException(
                code=ResponseCode.CURRENT_PASSWORD_REQUIRED,
                message="Enter your current password to set a new one."
            )
        if not verify_password(current_password, current_user.password_hash):
            raise ValidationException(
                code=ResponseCode.CURRENT_PASSWORD_INCORRECT,
                message="The current password is incorrect."
            )

    # validate user data to update
    if "username" in fields:
        current_user.username = validate_username(fields["username"])

    if "password" in fields:
        current_user.password_hash = hash_password(validate_password(fields["password"]))
        # invalidates every access/refresh token issued so far
        current_user.token_version += 1

    if "premium" in fields:
        current_user.premium = fields["premium"]

    if "consent" in fields:
        current_user.consent = fields["consent"]

    if "device_id" in fields:
        current_user.device_id = validate_device_id(fields["device_id"])

    # update user data
    user = user_repository.update(db, current_user)

    response = get_profile(user)

    # the password change invalidated the old tokens: issue new ones so the
    # device that made the change keeps its session
    if "password" in fields:
        response["access_token"] = create_token(
            user.id, config.ACCESS_EXPIRE_MINUTES, "access", user.token_version
        )
        response["refresh_token"] = create_token(
            user.id, config.REFRESH_EXPIRE_MINUTES, "refresh", user.token_version
        )

    return response


def link_device(
    device_data: DeviceDataInput,
    db: Session,
    current_user: User
):
    user = user_repository.set_device_id(
        db, current_user, validate_device_id(device_data.device_id)
    )

    return get_profile(user)


def delete_account(
    db: Session,
    current_user: User,
):
    # purges the account and everything related (readings, reports)
    user_repository.delete(db, current_user)


def delete_my_data(
    db: Session,
    current_user: User,
):
    # purges readings and reports; the account (and the paired device) stays
    user_repository.delete_readings_and_reports(db, current_user)


def unlink_device(
    db: Session,
    current_user: User
):
    user_repository.set_device_id(db, current_user, None)
    