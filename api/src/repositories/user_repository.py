"""Data access layer for User model."""

from __future__ import annotations

from typing import cast

from src.core.database import db
from src.models.user import User


def find_by_email(email: str) -> User | None:
    """Find an active user by email address.

    Filters out soft-deleted records (deleted_at IS NULL).
    Returns None if no matching user exists.
    """
    return cast(
        User | None,
        db.session.query(User)
        .filter(User.email == email, User.deleted_at.is_(None))
        .first(),
    )


def find_by_id(user_id: str) -> User | None:
    """Find an active user by ID.

    Filters out soft-deleted records (deleted_at IS NULL).
    Returns None if no matching user exists.
    """
    return cast(
        User | None,
        db.session.query(User)
        .filter(User.id == user_id, User.deleted_at.is_(None))
        .first(),
    )


def create_user(name: str, email: str, password_hash: str) -> User:
    """Create and persist a new user record.

    The caller is responsible for passing an already-hashed password.
    Commits the session and returns the persisted User instance.
    """
    user = User(name=name, email=email, password_hash=password_hash)
    db.session.add(user)
    db.session.commit()
    return user
