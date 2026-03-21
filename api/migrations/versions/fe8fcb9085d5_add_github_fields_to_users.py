"""add github fields to users

Revision ID: fe8fcb9085d5
Revises: 39f0a9b23df5
Create Date: 2026-03-20 10:00:00.000000

"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "fe8fcb9085d5"
down_revision: Union[str, None] = "39f0a9b23df5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("github_access_token", sa.Text(), nullable=True),
    )
    op.add_column(
        "users",
        sa.Column("github_username", sa.String(length=255), nullable=True),
    )
    op.add_column(
        "users",
        sa.Column("selected_repository", sa.String(length=255), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("users", "selected_repository")
    op.drop_column("users", "github_username")
    op.drop_column("users", "github_access_token")
