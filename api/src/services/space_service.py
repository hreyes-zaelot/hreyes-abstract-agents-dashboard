"""Business logic for Space CRUD operations."""

from __future__ import annotations

import logging
from datetime import UTC, datetime

from src.core.errors import ForbiddenError, ResourceNotFoundError
from src.repositories import space_repository
from src.schemas.space import CreateSpaceRequest, SpaceResponse, UpdateSpaceRequest

logger = logging.getLogger(__name__)


def create_space(user_id: str, data: CreateSpaceRequest) -> SpaceResponse:
    """Create a new space and add the creator as a member."""
    space = space_repository.create_space(
        name=data.name,
        solution_directory=data.solution_directory,
        pipeline_entry_point=data.pipeline_entry_point,
        environment_activation_command=data.environment_activation_command,
    )
    space_repository.add_member(space.id, user_id, role="owner")

    logger.info(
        "action=create resource=space resource_id=%s actor_id=%s timestamp=%s",
        space.id,
        user_id,
        datetime.now(UTC).isoformat(),
    )

    return SpaceResponse(
        id=space.id,
        name=space.name,
        solution_directory=space.solution_directory,
        pipeline_entry_point=space.pipeline_entry_point,
        environment_activation_command=space.environment_activation_command,
        selected_repository=space.selected_repository,
        created_at=space.created_at.isoformat(),
        updated_at=space.updated_at.isoformat(),
    )


def get_user_spaces(user_id: str) -> list[SpaceResponse]:
    """Return all spaces the user is a member of."""
    spaces = space_repository.get_spaces_for_user(user_id)
    return [
        SpaceResponse(
            id=s.id,
            name=s.name,
            solution_directory=s.solution_directory,
            pipeline_entry_point=s.pipeline_entry_point,
            environment_activation_command=s.environment_activation_command,
            selected_repository=s.selected_repository,
            created_at=s.created_at.isoformat(),
            updated_at=s.updated_at.isoformat(),
        )
        for s in spaces
    ]


def get_space(space_id: str, user_id: str) -> SpaceResponse:
    """Fetch a single space, validating membership."""
    space = space_repository.get_space_by_id(space_id)
    if space is None:
        raise ResourceNotFoundError(f"Space {space_id} not found")

    validate_space_access(space_id, user_id)

    return SpaceResponse(
        id=space.id,
        name=space.name,
        solution_directory=space.solution_directory,
        pipeline_entry_point=space.pipeline_entry_point,
        environment_activation_command=space.environment_activation_command,
        selected_repository=space.selected_repository,
        created_at=space.created_at.isoformat(),
        updated_at=space.updated_at.isoformat(),
    )


def update_space(
    space_id: str, user_id: str, data: UpdateSpaceRequest
) -> SpaceResponse:
    """Update a space, validating membership first."""
    space = space_repository.get_space_by_id(space_id)
    if space is None:
        raise ResourceNotFoundError(f"Space {space_id} not found")

    validate_space_access(space_id, user_id)

    update_fields = data.model_dump(exclude_unset=True)
    space_repository.update_space(space, **update_fields)

    logger.info(
        "action=update resource=space resource_id=%s actor_id=%s timestamp=%s",
        space_id,
        user_id,
        datetime.now(UTC).isoformat(),
    )

    return SpaceResponse(
        id=space.id,
        name=space.name,
        solution_directory=space.solution_directory,
        pipeline_entry_point=space.pipeline_entry_point,
        environment_activation_command=space.environment_activation_command,
        selected_repository=space.selected_repository,
        created_at=space.created_at.isoformat(),
        updated_at=space.updated_at.isoformat(),
    )


def validate_space_access(space_id: str, user_id: str) -> None:
    """Raise ForbiddenError if user is not a member of the space."""
    if not space_repository.is_member(space_id, user_id):
        raise ForbiddenError(f"User {user_id} is not a member of space {space_id}")
