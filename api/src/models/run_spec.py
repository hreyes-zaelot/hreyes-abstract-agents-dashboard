"""SQLAlchemy ORM model for the run_specs join table."""

from __future__ import annotations

from sqlalchemy import ForeignKey, Index, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from src.core.database import Base


class RunSpec(Base):
    """Represents the ordered association between a Run and a Spec."""

    __tablename__ = "run_specs"

    run_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("runs.id"),
        nullable=False,
    )
    spec_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("specs.id"),
        nullable=False,
    )
    position: Mapped[int] = mapped_column(Integer, nullable=False)

    run: Mapped[Run] = relationship("Run", back_populates="specs")  # noqa: F821
    spec: Mapped[Spec] = relationship("Spec")  # noqa: F821

    __table_args__ = (
        UniqueConstraint("run_id", "spec_id", name="uq_run_specs_run_id_spec_id"),
        UniqueConstraint("run_id", "position", name="uq_run_specs_run_id_position"),
        Index("ix_run_specs_run_id", "run_id"),
        Index("ix_run_specs_spec_id", "spec_id"),
    )

    def __repr__(self) -> str:
        return f"<RunSpec(run_id={self.run_id}, spec_id={self.spec_id}, position={self.position})>"
