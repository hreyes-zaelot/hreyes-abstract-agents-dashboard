"""Add depends_on_spec_id column to runs table.

Revision ID: 59916896aa8c
Revises: 6acdf9813027
Create Date: 2026-03-26 00:00:00.000000
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision: str = "59916896aa8c"
down_revision: str = "6acdf9813027"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "runs",
        sa.Column(
            "depends_on_spec_id",
            sa.String(36),
            sa.ForeignKey("specs.id", name="fk_runs_depends_on_spec_id_specs"),
            nullable=True,
        ),
    )


def downgrade() -> None:
    op.drop_constraint("fk_runs_depends_on_spec_id_specs", "runs", type_="foreignkey")
    op.drop_column("runs", "depends_on_spec_id")
