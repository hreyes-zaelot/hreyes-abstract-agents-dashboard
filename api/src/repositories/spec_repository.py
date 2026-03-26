"""Data access layer for Spec model."""

from __future__ import annotations

from datetime import datetime
from typing import cast

from src.core.database import db
from src.core.errors import ResourceNotFoundError
from src.models.spec import Spec


def create_spec(
    title: str,
    content: str,
    owner_id: str,
    figma: dict | None = None,
    sort: int | None = None,
    depends_on: str | None = None,
    branch_name: str | None = None,
    space_id: str | None = None,
) -> Spec:
    """Create and persist a new spec record."""
    spec = Spec(
        title=title,
        content=content,
        owner_id=owner_id,
        figma=figma,
        sort=sort,
        depends_on=depends_on,
        branch_name=branch_name,
        space_id=space_id,
    )
    db.session.add(spec)
    db.session.commit()
    return spec


def update_spec(spec_id: str, **kwargs: object) -> Spec:
    """Update fields on a spec and return the updated instance."""
    spec = find_by_id(spec_id)
    if spec is None:
        raise ResourceNotFoundError(f"Spec {spec_id} not found")

    for key, value in kwargs.items():
        setattr(spec, key, value)

    db.session.commit()
    return spec


def find_by_id(spec_id: str) -> Spec | None:
    """Find an active spec by ID. Filters soft-deleted records."""
    return cast(
        Spec | None,
        db.session.query(Spec)
        .filter(Spec.id == spec_id, Spec.deleted_at.is_(None))
        .first(),
    )


def list_by_owner(
    owner_id: str,
    cursor: str | None = None,
    limit: int = 20,
    space_id: str | None = None,
) -> list[Spec]:
    """Return specs owned by the given user, ordered by created_at DESC."""
    query = db.session.query(Spec).filter(
        Spec.owner_id == owner_id,
        Spec.deleted_at.is_(None),
    )

    if space_id is not None:
        query = query.filter(Spec.space_id == space_id)

    if cursor is not None:
        cursor_dt = datetime.fromisoformat(cursor)
        query = query.filter(Spec.created_at < cursor_dt)

    return cast(
        list[Spec],
        query.order_by(Spec.created_at.desc()).limit(limit).all(),
    )
