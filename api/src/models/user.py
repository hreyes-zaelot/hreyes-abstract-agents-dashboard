"""SQLAlchemy ORM model for the users table."""

from __future__ import annotations

from sqlalchemy import Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from src.core.database import Base


class User(Base):
    """Represents a user in the authentication system."""

    __tablename__ = "users"

    email: Mapped[str] = mapped_column(
        String(120),
        unique=True,
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(128), nullable=False)
    github_access_token: Mapped[str | None] = mapped_column(
        Text(), nullable=True, default=None
    )
    github_username: Mapped[str | None] = mapped_column(
        String(255), nullable=True, default=None
    )
    selected_repository: Mapped[str | None] = mapped_column(
        String(255), nullable=True, default=None
    )

    __table_args__ = (
        Index("ix_users_email_active", "email", "deleted_at"),
    )

    def __repr__(self) -> str:
        return f"<User id={self.id} email={self.email}>"
