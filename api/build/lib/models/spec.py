"""SQLAlchemy ORM model for the specs table."""

from __future__ import annotations

from sqlalchemy import JSON, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from src.core.database import Base


class Spec(Base):
    """Represents a spec (requirement definition) in the system."""

    __tablename__ = "specs"

    title: Mapped[str] = mapped_column(String, nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    figma: Mapped[dict | None] = mapped_column(JSON, nullable=True, default=None)
    sort: Mapped[int | None] = mapped_column(Integer, nullable=True, default=None)
    depends_on: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("specs.id"),
        nullable=True,
        default=None,
    )
    owner_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id"),
        nullable=False,
    )
    branch_name: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
        default=None,
    )
    space_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("spaces.id"),
        nullable=True,
        default=None,
    )

    __table_args__ = (
        Index("ix_specs_owner_id", "owner_id"),
        Index("ix_specs_depends_on", "depends_on"),
        Index("ix_specs_space_id", "space_id"),
    )

    def __repr__(self) -> str:
        return f"<Spec(id={self.id}, title='{self.title}')>"
