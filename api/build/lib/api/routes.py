"""Main API blueprint that registers all sub-blueprints and the health endpoint."""

from __future__ import annotations

from typing import Any

from flask import Blueprint, jsonify

from src.api.auth_routes import auth_bp
from src.api.github_routes import github_bp
from src.api.run_routes import run_bp
from src.api.space_routes import space_bp
from src.api.spec_routes import spec_bp

api_bp = Blueprint("api", __name__)

api_bp.register_blueprint(auth_bp, url_prefix="/auth")
api_bp.register_blueprint(spec_bp, url_prefix="/specs")
api_bp.register_blueprint(space_bp, url_prefix="/spaces")
api_bp.register_blueprint(github_bp, url_prefix="/github")
api_bp.register_blueprint(run_bp, url_prefix="/runs")


@api_bp.get("/health")
def health() -> tuple[Any, int]:
    """Liveness/readiness health check endpoint."""
    return jsonify({"status": "healthy"}), 200
