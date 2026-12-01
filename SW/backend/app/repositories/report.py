from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.report import WeeklyReport
from app.models.user import User


def get_weekly_report(db: Session, user: User) -> WeeklyReport | None:
    stmt = select(WeeklyReport).where(WeeklyReport.user_id == user.id)
    return db.scalar(stmt)


def delete(db: Session, report: WeeklyReport) -> None:
    db.delete(report)
    db.commit()


def create(db: Session, report: WeeklyReport) -> WeeklyReport:
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


def save(db: Session, report: WeeklyReport) -> None:
    db.commit()
