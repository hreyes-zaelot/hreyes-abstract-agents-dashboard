"""Data access layer for Spec model."""

from __future__ import annotations

from datetime import datetime
from typing import cast

from src.core.database import db
from src.models.spec import Spec


def create_spec(
    title: str,
    content: str,
    owner_id: str,
    figma: dict | None = None,
    sort: int | None = None,
    depends_on: str | None = None,
    branch_name: str | None = None,
) -> Spec:
    """Create and persist a new spec record.

    Auto-generates id and timestamps via Base. Commits the session and
    returns the persisted Spec instance.
    """
    spec = Spec(
        title=title,
        content=content,
        owner_id=owner_id,
        figma=figma,
        sort=sort,
        depends_on=depends_on,
        branch_name=branch_name,
    )
    db.session.add(spec)
    db.session.commit()
    return spec


def find_by_id(spec_id: str) -> Spec | None:
    """Find an active spec by ID.

    Filters out soft-deleted records (deleted_at IS NULL).
    Returns None if no matching spec exists.
    """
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
) -> list[Spec]:
    """Return specs owned by the given user, ordered by created_at DESC.

    Filters: deleted_at IS NULL, owner_id matches.
    When cursor is provided (ISO 8601 string), returns only specs with
    created_at < cursor for cursor-based (keyset) pagination.
    """
    query = db.session.query(Spec).filter(
        Spec.owner_id == owner_id,
        Spec.deleted_at.is_(None),
    )

    if cursor is not None:
        cursor_dt = datetime.fromisoformat(cursor)
        query = query.filter(Spec.created_at < cursor_dt)

    return cast(
        list[Spec],
        query.order_by(Spec.created_at.desc()).limit(limit).all(),
    )
