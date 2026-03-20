"""Flask Blueprint for authentication endpoints (login, register)."""

from __future__ import annotations

from typing import Any

from flask import Blueprint, jsonify, request
from pydantic import ValidationError

from src.schemas.auth import LoginRequest, RegisterRequest
from src.services import auth_service

auth_bp = Blueprint("auth", __name__)


@auth_bp.post("/login")
def login() -> tuple[Any, int]:
    """Authenticate a user and return a JWT access token."""
    body = request.get_json(force=False)
    if body is None:
        return jsonify(
            {"code": "VALIDATION_ERROR", "message": "Request body must be JSON", "details": None}
        ), 400

    try:
        payload = LoginRequest(**body)
    except ValidationError as exc:
        details = [
            {"field": err["loc"][0], "error": err["msg"]}
            for err in exc.errors()
            if err["loc"]
        ]
        return jsonify(
            {"code": "VALIDATION_ERROR", "message": "Invalid input", "details": details}
        ), 422

    result = auth_service.login(payload.email, payload.password)
    return jsonify(result.model_dump()), 200


@auth_bp.post("/register")
def register() -> tuple[Any, int]:
    """Create a new user account and return a JWT access token."""
    body = request.get_json(force=False)
    if body is None:
        return jsonify(
            {"code": "VALIDATION_ERROR", "message": "Request body must be JSON", "details": None}
        ), 400

    try:
        payload = RegisterRequest(**body)
    except ValidationError as exc:
        details = [
            {"field": err["loc"][0], "error": err["msg"]}
            for err in exc.errors()
            if err["loc"]
        ]
        return jsonify(
            {"code": "VALIDATION_ERROR", "message": "Invalid input", "details": details}
        ), 422

    result = auth_service.register(payload.name, payload.email, payload.password)
    return jsonify(result.model_dump()), 201
