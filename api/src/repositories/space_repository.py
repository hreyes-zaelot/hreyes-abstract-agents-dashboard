"""Data access layer for Space and SpaceMember models."""

from __future__ import annotations

from typing import cast

from src.core.database import db
from src.models.space import Space, SpaceMember


def create_space(
    name: str,
    environment_activation_command: str = "source venv/bin/activate",
    solution_directory: str | None = None,
    pipeline_entry_point: str | None = None,
) -> Space:
    """Create and persist a new space."""
    space = Space(
        name=name,
        solution_directory=solution_directory,
        pipeline_entry_point=pipeline_entry_point,
        environment_activation_command=environment_activation_command,
    )
    db.session.add(space)
    db.session.commit()
    return space


def get_space_by_id(space_id: str) -> Space | None:
    """Find an active space by ID. Filters soft-deleted records."""
    return cast(
        Space | None,
        db.session.query(Space)
        .filter(Space.id == space_id, Space.deleted_at.is_(None))
        .first(),
    )


def get_spaces_for_user(user_id: str) -> list[Space]:
    """Return all active spaces where the user is a member."""
    return cast(
        list[Space],
        db.session.query(Space)
        .join(SpaceMember, SpaceMember.space_id == Space.id)
        .filter(
            SpaceMember.user_id == user_id,
            Space.deleted_at.is_(None),
            SpaceMember.deleted_at.is_(None),
        )
        .all(),
    )


def update_space(space: Space, **fields: object) -> Space:
    """Update space with provided field values."""
    for key, value in fields.items():
        if value is not None or key == "selected_repository":
            setattr(space, key, value)
    db.session.commit()
    return space


def add_member(space_id: str, user_id: str, role: str = "owner") -> SpaceMember:
    """Add a user as a member of a space."""
    member = SpaceMember(
        space_id=space_id,
        user_id=user_id,
        role=role,
    )
    db.session.add(member)
    db.session.commit()
    return member


def is_member(space_id: str, user_id: str) -> bool:
    """Check if user is an active member of the space."""
    result = (
        db.session.query(SpaceMember)
        .filter(
            SpaceMember.space_id == space_id,
            SpaceMember.user_id == user_id,
            SpaceMember.deleted_at.is_(None),
        )
        .first()
    )
    return result is not None
