"""Add space_id column to specs table.

Revision ID: 68cd675ca22d
Revises: 802b3947e431
Create Date: 2025-01-01 00:01:00.000000
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision: str = "68cd675ca22d"
down_revision: str = "b3c4d5e6f7a8"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "specs",
        sa.Column("space_id", sa.String(36), sa.ForeignKey("spaces.id"), nullable=True),
    )
    op.create_index("ix_specs_space_id", "specs", ["space_id"])


def downgrade() -> None:
    op.drop_index("ix_specs_space_id", table_name="specs")
    op.drop_column("specs", "space_id")
