"""Application factory for the Flask API."""

from __future__ import annotations

import re
from typing import Any

from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from pydantic import ValidationError

from src.core.config import AppConfig, load_config
from src.core.database import db
from src.core.errors import (
    AuthenticationError,
    BadRequestError,
    DomainError,
    DuplicateResourceError,
    ForbiddenError,
    ResourceNotFoundError,
    ValidationDomainError,
)


def create_app(config: AppConfig | None = None) -> Flask:
    """Assemble and configure the Flask application instance."""
    if config is None:
        config = load_config()

    app = Flask(__name__)

    # Database
    if config.testing:
        app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///:memory:"
    else:
        app.config["SQLALCHEMY_DATABASE_URI"] = config.database_url

    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    if not config.testing:
        app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {
            "pool_size": config.db_pool_size,
            "max_overflow": config.db_max_overflow,
            "pool_timeout": config.db_pool_timeout,
        }
    app.config["JWT_SECRET_KEY"] = config.jwt_secret_key
    app.config["TESTING"] = config.testing
    app.config["DEBUG"] = config.debug
    app.config["APP_CONFIG"] = config

    # Initialize database
    db.init_app(app)

    from flask_migrate import Migrate

    Migrate(app, db)

    with app.app_context():
        import src.models  # noqa: F401 — register ORM models with SQLAlchemy metadata

        if config.testing:
            db.create_all()
        else:
            from flask_migrate import upgrade as migrate_upgrade

            migrate_upgrade()

    # CORS — config-driven origins in production, localhost fallback in dev
    if config.cors_origins:
        allowed_origins = [o.strip() for o in config.cors_origins.split(",") if o.strip()]
        CORS(app, origins=allowed_origins)
    else:
        CORS(app, origins=re.compile(r"http://localhost(:\d+)?$"))

    # JWT
    JWTManager(app)

    # Blueprints
    from src.api.routes import api_bp

    app.register_blueprint(api_bp, url_prefix="/api")

    # Root-level health and home endpoints
    @app.get("/health")
    def health() -> tuple[Any, int]:
        """Root-level health check."""
        return jsonify({"status": "ok"}), 200

    @app.get("/")
    def home() -> tuple[Any, int]:
        """Root home endpoint."""
        return jsonify({"message": "python-flask-template"}), 200

    # Error handlers
    _register_error_handlers(app)

    return app


def _register_error_handlers(app: Flask) -> None:
    """Register centralized exception-to-HTTP mapping."""

    @app.errorhandler(BadRequestError)
    def handle_bad_request(exc: BadRequestError) -> tuple[Any, int]:
        return (
            jsonify({"code": exc.code, "message": exc.message, "details": exc.details}),
            400,
        )

    @app.errorhandler(AuthenticationError)
    def handle_auth_error(exc: AuthenticationError) -> tuple[Any, int]:
        return (
            jsonify({"code": exc.code, "message": exc.message, "details": exc.details}),
            401,
        )

    @app.errorhandler(ForbiddenError)
    def handle_forbidden(exc: ForbiddenError) -> tuple[Any, int]:
        return (
            jsonify({"code": exc.code, "message": exc.message, "details": exc.details}),
            403,
        )

    @app.errorhandler(ResourceNotFoundError)
    def handle_not_found(exc: ResourceNotFoundError) -> tuple[Any, int]:
        return (
            jsonify({"code": exc.code, "message": exc.message, "details": exc.details}),
            404,
        )

    @app.errorhandler(DuplicateResourceError)
    def handle_duplicate(exc: DuplicateResourceError) -> tuple[Any, int]:
        return (
            jsonify({"code": exc.code, "message": exc.message, "details": exc.details}),
            409,
        )

    @app.errorhandler(ValidationDomainError)
    def handle_validation(exc: ValidationDomainError) -> tuple[Any, int]:
        return (
            jsonify({"code": exc.code, "message": exc.message, "details": exc.details}),
            422,
        )

    @app.errorhandler(ValidationError)
    def handle_pydantic_validation(exc: ValidationError) -> tuple[Any, int]:
        details = [
            {
                "field": str(err["loc"][0]) if err["loc"] else "unknown",
                "error": err["msg"],
            }
            for err in exc.errors()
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

    @app.errorhandler(DomainError)
    def handle_domain_error(exc: DomainError) -> tuple[Any, int]:
        return (
            jsonify({"code": exc.code, "message": exc.message, "details": exc.details}),
            500,
        )
