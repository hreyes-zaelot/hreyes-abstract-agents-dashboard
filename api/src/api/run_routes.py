"""Flask Blueprint for run endpoints."""

from __future__ import annotations

from typing import Any

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from pydantic import ValidationError

from src.schemas.run import CreateRunRequest, UpdateRunRequest
from src.services import run_executor_service, run_service

run_bp = Blueprint("runs", __name__)

_MISSING_SPACE = {
    "code": "VALIDATION_ERROR",
    "message": "X-Space-Id header required",
    "details": None,
}
_MISSING_BODY = {
    "code": "VALIDATION_ERROR",
    "message": "Request body must be JSON",
    "details": None,
}


@run_bp.get("/available-specs")
@jwt_required()
def list_available_specs() -> tuple[Any, int]:
    """Return specs not assigned to any run in the current space (200)."""
    space_id: str | None = request.headers.get("X-Space-Id")
    if not space_id:
        return jsonify(_MISSING_SPACE), 400

    current_run_id: str | None = request.args.get("current_run_id", None)
    results = run_service.list_available_specs(space_id, current_run_id)
    return jsonify(results), 200


@run_bp.get("/completed-run-specs")
@jwt_required()
def list_completed_run_specs() -> tuple[Any, int]:
    """Return specs from completed runs usable as starting points (200)."""
    space_id: str | None = request.headers.get("X-Space-Id")
    if not space_id:
        return jsonify(_MISSING_SPACE), 400
    results = run_service.list_completed_run_specs(space_id)
    return jsonify([item.model_dump() for item in results]), 200


@run_bp.post("")
@jwt_required()
def create_run() -> tuple[Any, int]:
    """Create a new run and return the full detail response (201)."""
    body = request.get_json(force=False)
    if body is None:
        return jsonify(_MISSING_BODY), 400

    try:
        payload = CreateRunRequest(**body)
    except ValidationError as exc:
        details = [
            {"field": str(err["loc"][0]) if err["loc"] else "unknown", "error": err["msg"]}
            for err in exc.errors()
        ]
        return (
            jsonify({"code": "VALIDATION_ERROR", "message": "Invalid input", "details": details}),
            422,
        )

    owner_id = get_jwt_identity()
    space_id: str | None = request.headers.get("X-Space-Id")
    if not space_id:
        return jsonify(_MISSING_SPACE), 400

    result = run_service.create_run(owner_id, payload, space_id)
    return jsonify(result.model_dump()), 201


@run_bp.get("")
@jwt_required()
def list_runs() -> tuple[Any, int]:
    """Return runs for the current space (200)."""
    space_id: str | None = request.headers.get("X-Space-Id")
    if not space_id:
        return jsonify(_MISSING_SPACE), 400

    cursor: str | None = request.args.get("cursor", None)
    limit: int = int(request.args.get("limit", 20))

    results = run_service.list_runs(space_id, cursor=cursor, limit=limit)
    return jsonify([item.model_dump() for item in results]), 200


@run_bp.get("/<run_id>")
@jwt_required()
def get_run(run_id: str) -> tuple[Any, int]:
    """Return the full detail for a single run (200)."""
    result = run_service.get_run(run_id)
    return jsonify(result.model_dump()), 200


@run_bp.put("/<run_id>")
@jwt_required()
def update_run(run_id: str) -> tuple[Any, int]:
    """Update a run's name and/or spec ordering (200)."""
    body = request.get_json(force=False)
    if body is None:
        return jsonify(_MISSING_BODY), 400

    try:
        payload = UpdateRunRequest(**body)
    except ValidationError as exc:
        details = [
            {"field": str(err["loc"][0]) if err["loc"] else "unknown", "error": err["msg"]}
            for err in exc.errors()
        ]
        return (
            jsonify({"code": "VALIDATION_ERROR", "message": "Invalid input", "details": details}),
            422,
        )

    result = run_service.update_run(run_id, payload)
    return jsonify(result.model_dump()), 200


@run_bp.delete("/<run_id>")
@jwt_required()
def delete_run(run_id: str) -> tuple[Any, int]:
    """Soft-delete a run (204)."""
    run_service.delete_run(run_id)
    return "", 204


@run_bp.post("/<run_id>/execute")
@jwt_required()
def execute_run(run_id: str) -> tuple[Any, int]:
    """Trigger execution of a run (202)."""
    run_executor_service.execute_run(run_id)
    return "", 202


@run_bp.get("/<run_id>/progress")
@jwt_required()
def get_run_progress(run_id: str) -> tuple[Any, int]:
    """Get per-spec progress for a run (200)."""
    result = run_executor_service.get_run_progress(run_id)
    return jsonify(result.model_dump()), 200


@run_bp.get("/<run_id>/log")
@jwt_required()
def get_run_log(run_id: str) -> tuple[Any, int]:
    """Get pipeline debug log for a run (200)."""
    result = run_executor_service.get_run_log(run_id)
    return jsonify(result.model_dump()), 200
