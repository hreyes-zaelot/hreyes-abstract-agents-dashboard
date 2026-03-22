"""Move selected_repository from users to spaces (drop from users).

Revision ID: 3a309b7061ff
Revises: 68cd675ca22d
Create Date: 2025-01-01 00:02:00.000000
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision: str = "3a309b7061ff"
down_revision: str = "68cd675ca22d"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.drop_column("users", "selected_repository")


def downgrade() -> None:
    op.add_column(
        "users",
        sa.Column("selected_repository", sa.String(255), nullable=True),
    )
