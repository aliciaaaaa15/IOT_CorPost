"""merge heads; rename weekly_reports -> weekly_report; one report per user

Revision ID: c4e8a1f63d92
Revises: b7d2f4a85c31, b7d4f2a91c35
Create Date: 2026-11-29 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = 'c4e8a1f63d92'
down_revision: Union[str, Sequence[str], None] = ('b7d2f4a85c31', 'b7d4f2a91c35')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.rename_table('weekly_reports', 'weekly_report')
    op.execute('ALTER INDEX weekly_reports_pkey RENAME TO weekly_report_pkey')
    op.execute(
        'ALTER TABLE weekly_report '
        'RENAME CONSTRAINT weekly_reports_user_id_fkey TO weekly_report_user_id_fkey'
    )

    # keep only the most recent report per user so the unique constraint can be added
    op.execute(
        """
        DELETE FROM weekly_report
        WHERE id NOT IN (
            SELECT DISTINCT ON (user_id) id
            FROM weekly_report
            ORDER BY user_id, week_start DESC, created_at DESC
        )
        """
    )

    # same name Postgres gives to a column-level unique=True
    op.create_unique_constraint('weekly_report_user_id_key', 'weekly_report', ['user_id'])


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_constraint('weekly_report_user_id_key', 'weekly_report', type_='unique')
    op.execute(
        'ALTER TABLE weekly_report '
        'RENAME CONSTRAINT weekly_report_user_id_fkey TO weekly_reports_user_id_fkey'
    )
    op.execute('ALTER INDEX weekly_report_pkey RENAME TO weekly_reports_pkey')
    op.rename_table('weekly_report', 'weekly_reports')
