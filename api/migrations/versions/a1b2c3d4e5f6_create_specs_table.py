"""create specs table

Revision ID: a1b2c3d4e5f6
Revises: fe8fcb9085d5
Create Date: 2026-03-20 10:00:00.000000

"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "a1b2c3d4e5f6"
down_revision: str | None = "802b3947e431"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "specs",
        sa.Column("title", sa.String(), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("figma", sa.JSON(), nullable=True),
        sa.Column("sort", sa.Integer(), nullable=True),
        sa.Column("depends_on", sa.String(length=36), nullable=True),
        sa.Column("owner_id", sa.String(length=36), nullable=False),
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.Column("deleted_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(
            ["depends_on"],
            ["specs.id"],
        ),
        sa.ForeignKeyConstraint(
            ["owner_id"],
            ["users.id"],
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_specs_owner_id", "specs", ["owner_id"], unique=False)
    op.create_index("ix_specs_depends_on", "specs", ["depends_on"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_specs_depends_on", table_name="specs")
    op.drop_index("ix_specs_owner_id", table_name="specs")
    op.drop_table("specs")
