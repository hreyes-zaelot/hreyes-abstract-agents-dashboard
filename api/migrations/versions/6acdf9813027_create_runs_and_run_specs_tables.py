"""Create runs and run_specs tables.

Revision ID: 6acdf9813027
Revises: 3a309b7061ff
Create Date: 2026-03-22 00:00:00.000000
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision: str = "6acdf9813027"
down_revision: str = "3a309b7061ff"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "runs",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("status", sa.String(50), nullable=False, server_default="draft"),
        sa.Column("started_at", sa.DateTime, nullable=True),
        sa.Column("completed_at", sa.DateTime, nullable=True),
        sa.Column("space_id", sa.String(36), sa.ForeignKey("spaces.id"), nullable=False),
        sa.Column("created_at", sa.DateTime, nullable=False),
        sa.Column("updated_at", sa.DateTime, nullable=False),
        sa.Column("deleted_at", sa.DateTime, nullable=True),
    )
    op.create_index("ix_runs_space_id", "runs", ["space_id"])

    op.create_table(
        "run_specs",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("run_id", sa.String(36), sa.ForeignKey("runs.id"), nullable=False),
        sa.Column("spec_id", sa.String(36), sa.ForeignKey("specs.id"), nullable=False),
        sa.Column("position", sa.Integer, nullable=False),
        sa.Column("created_at", sa.DateTime, nullable=False),
        sa.Column("updated_at", sa.DateTime, nullable=False),
        sa.Column("deleted_at", sa.DateTime, nullable=True),
        sa.UniqueConstraint("run_id", "spec_id", name="uq_run_specs_run_id_spec_id"),
        sa.UniqueConstraint("run_id", "position", name="uq_run_specs_run_id_position"),
    )
    op.create_index("ix_run_specs_run_id", "run_specs", ["run_id"])
    op.create_index("ix_run_specs_spec_id", "run_specs", ["spec_id"])


def downgrade() -> None:
    op.drop_index("ix_run_specs_spec_id", table_name="run_specs")
    op.drop_index("ix_run_specs_run_id", table_name="run_specs")
    op.drop_table("run_specs")
    op.drop_index("ix_runs_space_id", table_name="runs")
    op.drop_table("runs")
