import uuid
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.weekly_report import WeeklyReport


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    username: Mapped[str] = mapped_column(String(30))
    email: Mapped[str] = mapped_column(String(254), unique=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    # Embedded in every JWT ("ver" claim). Incrementing it invalidates all issued tokens
    token_version: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    premium: Mapped[bool] = mapped_column(Boolean, default=False)
    consent: Mapped[bool] = mapped_column(Boolean, default=False)
    # Plain column, no FK (readings.device_id is not unique)
    device_id: Mapped[str | None] = mapped_column(String(32), unique=True)

    # Deleting a user also deletes their reports
    weekly_reports: Mapped[list["WeeklyReport"]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
