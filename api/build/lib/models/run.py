"""SQLAlchemy ORM model for the runs table."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from src.core.database import Base


class Run(Base):
    """Represents a run — a grouped, ordered execution of specs."""

    __tablename__ = "runs"

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    status: Mapped[str] = mapped_column(String(50), nullable=False, default="draft")
    started_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True, default=None)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True, default=None)
    space_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("spaces.id"),
        nullable=False,
    )

    specs: Mapped[list[RunSpec]] = relationship(  # noqa: F821
        "RunSpec",
        back_populates="run",
        order_by="RunSpec.position",
    )

    __table_args__ = (Index("ix_runs_space_id", "space_id"),)

    def __repr__(self) -> str:
        return f"<Run(id={self.id}, name='{self.name}', status='{self.status}')>"
