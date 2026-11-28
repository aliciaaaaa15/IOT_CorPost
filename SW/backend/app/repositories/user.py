from sqlalchemy import delete as sa_delete
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictException
from app.core.response_codes import ResponseCode
from app.models.reading import Reading
from app.models.user import User
from app.models.weekly_report import WeeklyReport

def get_by_id(db: Session, user_id: str) -> User | None:
    return db.get(User, user_id)


def get_by_email(db: Session, email: str) -> User | None:
    stmt = select(User).where(User.email==email)
    return db.scalar(stmt)

def create(
    db: Session,
    email: str,
    username: str,
    password_hash: str
) -> User:

    user = User(
        email=email,
        username=username,
        password_hash=password_hash,
        premium=False,
        consent=False,
        device_id=None
    )

    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        # two concurrent registrations passed the get_by_email check: the unique(email) wins
        db.rollback()
        raise ConflictException(
            code=ResponseCode.EMAIL_ALREADY_REGISTERED,
            message="Email already registered.",
        )
    db.refresh(user)

    return user


def update(db: Session, user: User) -> User:
    db.commit() 
    db.refresh(user)
    return user


def set_device_id(db: Session, user: User, new_device_id: str | None) -> User:
    """Pair the user with a device (or unpair with None).
    The readings of the device being replaced are deleted in the same transaction."""
    if new_device_id == user.device_id:
        return user  # nothing changes, keep the readings

    try:
        _delete_readings(db, user)  # still the OLD device_id here
        user.device_id = new_device_id
        db.commit()
    except IntegrityError:
        # a device con only be registered for one user, device_id is unique
        db.rollback()
        raise ConflictException(
            code=ResponseCode.DEVICE_ALREADY_REGISTERED,
            message="Device already registered.",
        )
    db.refresh(user)
    return user


def _delete_readings(db: Session, user: User) -> None:
    """Readings are linked by device_id (no FK). No commit."""
    if user.device_id is not None:
        db.execute(sa_delete(Reading).where(Reading.device_id == user.device_id))


def delete(db: Session, user: User) -> None:
    # weekly reports go with the user (ON DELETE CASCADE)
    _delete_readings(db, user)
    db.delete(user)
    db.commit()


def delete_readings_and_reports(db: Session, user: User) -> None:
    """Delete the user's readings and weekly reports. The account stays."""
    _delete_readings(db, user)
    db.execute(sa_delete(WeeklyReport).where(WeeklyReport.user_id == user.id))
    db.commit()
