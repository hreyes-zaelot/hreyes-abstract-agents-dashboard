"""Flask Blueprint for space CRUD endpoints."""

from __future__ import annotations

from typing import Any

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from pydantic import ValidationError

from src.schemas.space import CreateSpaceRequest, UpdateSpaceRequest
from src.services import space_service

space_bp = Blueprint("spaces", __name__)


@space_bp.post("")
@jwt_required()
def create_space() -> tuple[Any, int]:
    """Create a new space. Returns 201 with space detail."""
    body = request.get_json(force=False)
    if body is None:
        return (
            jsonify(
                {
                    "code": "VALIDATION_ERROR",
                    "message": "Request body must be JSON",
                    "details": None,
                }
            ),
            400,
        )

    try:
        payload = CreateSpaceRequest(**body)
    except ValidationError as exc:
        details = [
            {"field": err["loc"][0], "error": err["msg"]}
            for err in exc.errors()
            if err["loc"]
        ]
        return (
            jsonify(
                {
                    "code": "VALIDATION_ERROR",
                    "message": "Invalid input",
                    "details": details,
                }
            ),
            422,
        )

    user_id = get_jwt_identity()
    result = space_service.create_space(user_id, payload)
    return jsonify(result.model_dump()), 201


@space_bp.get("")
@jwt_required()
def list_spaces() -> tuple[Any, int]:
    """Return all spaces for the authenticated user."""
    user_id = get_jwt_identity()
    results = space_service.get_user_spaces(user_id)
    return jsonify([r.model_dump() for r in results]), 200


@space_bp.get("/<space_id>")
@jwt_required()
def get_space(space_id: str) -> tuple[Any, int]:
    """Return a single space (requires membership)."""
    user_id = get_jwt_identity()
    result = space_service.get_space(space_id, user_id)
    return jsonify(result.model_dump()), 200


@space_bp.patch("/<space_id>")
@jwt_required()
def update_space(space_id: str) -> tuple[Any, int]:
    """Update a space (requires membership)."""
    body = request.get_json(force=False)
    if body is None:
        return (
            jsonify(
                {
                    "code": "VALIDATION_ERROR",
                    "message": "Request body must be JSON",
                    "details": None,
                }
            ),
            400,
        )

    try:
        payload = UpdateSpaceRequest(**body)
    except ValidationError as exc:
        details = [
            {"field": err["loc"][0], "error": err["msg"]}
            for err in exc.errors()
            if err["loc"]
        ]
        return (
            jsonify(
                {
                    "code": "VALIDATION_ERROR",
                    "message": "Invalid input",
                    "details": details,
                }
            ),
            422,
        )

    user_id = get_jwt_identity()
    result = space_service.update_space(space_id, user_id, payload)
    return jsonify(result.model_dump()), 200
