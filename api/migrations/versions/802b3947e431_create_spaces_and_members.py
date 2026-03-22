"""Create spaces and space_members tables.

Revision ID: 802b3947e431
Revises: b3c4d5e6f7a8
Create Date: 2025-01-01 00:00:00.000000
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision: str = "802b3947e431"
down_revision: str = "b3c4d5e6f7a8"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "spaces",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("solution_directory", sa.String(1024), nullable=True),
        sa.Column("pipeline_entry_point", sa.String(1024), nullable=True),
        sa.Column(
            "environment_activation_command",
            sa.String(1024),
            nullable=False,
            server_default="source venv/bin/activate",
        ),
        sa.Column("selected_repository", sa.String(255), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.Column("deleted_at", sa.DateTime(), nullable=True),
    )

    op.create_table(
        "space_members",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column(
            "space_id", sa.String(36), sa.ForeignKey("spaces.id"), nullable=False
        ),
        sa.Column("role", sa.String(50), nullable=False, server_default="owner"),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.Column("deleted_at", sa.DateTime(), nullable=True),
        sa.UniqueConstraint("user_id", "space_id", name="uq_space_members_user_space"),
    )

    op.create_index("ix_space_members_user_id", "space_members", ["user_id"])
    op.create_index("ix_space_members_space_id", "space_members", ["space_id"])


def downgrade() -> None:
    op.drop_index("ix_space_members_space_id", table_name="space_members")
    op.drop_index("ix_space_members_user_id", table_name="space_members")
    op.drop_table("space_members")
    op.drop_table("spaces")
