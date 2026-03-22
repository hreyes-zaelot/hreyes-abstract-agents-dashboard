"""SQLAlchemy ORM models for the spaces and space_members tables."""

from __future__ import annotations

from sqlalchemy import ForeignKey, Index, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from src.core.database import Base


class Space(Base):
    """Represents a configured project environment (workspace)."""

    __tablename__ = "spaces"

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    solution_directory: Mapped[str | None] = mapped_column(
        String(1024), nullable=True, default=None
    )
    pipeline_entry_point: Mapped[str | None] = mapped_column(
        String(1024), nullable=True, default=None
    )
    environment_activation_command: Mapped[str] = mapped_column(
        String(1024), nullable=False, default="source venv/bin/activate"
    )
    selected_repository: Mapped[str | None] = mapped_column(
        String(255), nullable=True, default=None
    )

    members: Mapped[list[SpaceMember]] = relationship(
        "SpaceMember", back_populates="space"
    )

    def __repr__(self) -> str:
        return f"<Space id={self.id} name={self.name}>"


class SpaceMember(Base):
    """Join table for user-space membership."""

    __tablename__ = "space_members"

    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id"), nullable=False
    )
    space_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("spaces.id"), nullable=False
    )
    role: Mapped[str] = mapped_column(String(50), nullable=False, default="owner")

    space: Mapped[Space] = relationship("Space", back_populates="members")

    __table_args__ = (
        UniqueConstraint("user_id", "space_id", name="uq_space_members_user_space"),
        Index("ix_space_members_user_id", "user_id"),
        Index("ix_space_members_space_id", "space_id"),
    )

    def __repr__(self) -> str:
        return f"<SpaceMember user_id={self.user_id} space_id={self.space_id}>"
