"""Flask Blueprint for spec endpoints (list, detail, create)."""

from __future__ import annotations

from typing import Any

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from pydantic import ValidationError

from src.schemas.spec import CreateSpecRequest, UpdateSpecRequest
from src.services import spec_service

spec_bp = Blueprint("specs", __name__)


@spec_bp.post("")
@jwt_required()
def create_spec() -> tuple[Any, int]:
    """Create a new spec and return the full detail response (201)."""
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
        payload = CreateSpecRequest(**body)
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

    owner_id = get_jwt_identity()
    space_id: str | None = request.headers.get("X-Space-Id")
    result = spec_service.create_spec(owner_id, payload, space_id=space_id)
    return jsonify(result.model_dump()), 201


@spec_bp.get("")
@jwt_required()
def list_specs() -> tuple[Any, int]:
    """Return a paginated list of specs for the authenticated user (200)."""
    owner_id = get_jwt_identity()
    cursor: str | None = request.args.get("cursor", None)
    limit: int = int(request.args.get("limit", 20))
    space_id: str | None = request.headers.get("X-Space-Id")

    results = spec_service.list_specs(
        owner_id, cursor=cursor, limit=limit, space_id=space_id
    )
    return jsonify([item.model_dump() for item in results]), 200


@spec_bp.get("/folder")
@jwt_required()
def list_folder_specs_route() -> tuple[Any, int]:
    """Return specs parsed from the folder directory (200)."""
    results = spec_service.list_folder_specs()
    return jsonify([item.model_dump() for item in results]), 200


@spec_bp.get("/completed")
@jwt_required()
def list_completed_specs_route() -> tuple[Any, int]:
    """Return list of completed spec IDs (200)."""
    results = spec_service.list_completed_specs()
    return jsonify(results), 200


@spec_bp.put("/<spec_id>")
@jwt_required()
def update_spec(spec_id: str) -> tuple[Any, int]:
    """Update an existing spec and return the full detail response (200)."""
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
        payload = UpdateSpecRequest(**body)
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

    owner_id = get_jwt_identity()
    space_id: str | None = request.headers.get("X-Space-Id")
    result = spec_service.update_spec(spec_id, owner_id, payload, space_id=space_id)
    return jsonify(result.model_dump()), 200


@spec_bp.get("/<spec_id>")
@jwt_required()
def get_spec(spec_id: str) -> tuple[Any, int]:
    """Return the full detail for a single spec (200)."""
    owner_id = get_jwt_identity()
    result = spec_service.get_spec(spec_id, owner_id)
    return jsonify(result.model_dump()), 200
