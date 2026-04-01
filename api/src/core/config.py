"""Application configuration dataclass with environment variable loading."""

from __future__ import annotations

import os
from dataclasses import dataclass, field


@dataclass
class AppConfig:
    """Holds all application settings loaded from environment variables."""

    app_name: str = "dashboard"
    host: str = "0.0.0.0"
    port: int = 5000
    debug: bool = False
    testing: bool = False
    jwt_secret_key: str = field(
        default_factory=lambda: os.environ.get(
            "JWT_SECRET_KEY", "dev-unsafe-secret-change-in-prod"
        )
    )
    jwt_access_token_expires_minutes: int = 15
    jwt_refresh_token_expires_days: int = 30
    database_url: str = field(
        default_factory=lambda: os.environ.get(
            "DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/dashboard"
        )
    )
    db_pool_size: int = 5
    db_max_overflow: int = 10
    db_pool_timeout: int = 30
    specs_output_dir: str = field(
        default_factory=lambda: os.environ.get("SPECS_OUTPUT_DIR", "./specs_output")
    )
    specs_dir: str = field(
        default_factory=lambda: os.environ.get("SPECS_DIR", "../specs")
    )
    specs_folder_dir: str = field(
        default_factory=lambda: os.environ.get("SPECS_FOLDER_DIR", "./specs")
    )
    completed_specs_path: str = field(
        default_factory=lambda: os.environ.get(
            "COMPLETED_SPECS_PATH", "./.architect/completed_specs.json"
        )
    )
    github_client_id: str = field(
        default_factory=lambda: os.environ.get("GITHUB_CLIENT_ID", "")
    )
    github_client_secret: str = field(
        default_factory=lambda: os.environ.get("GITHUB_CLIENT_SECRET", "")
    )
    github_redirect_uri: str = field(
        default_factory=lambda: os.environ.get(
            "GITHUB_REDIRECT_URI", "http://localhost:3000/api/github/callback"
        )
    )
    cors_origins: str = field(
        default_factory=lambda: os.environ.get("CORS_ORIGINS", "")
    )
    s3_bucket_name: str = field(
        default_factory=lambda: os.environ.get("S3_BUCKET_NAME", "")
    )
    task_runner_url: str = field(
        default_factory=lambda: os.environ.get("TASK_RUNNER_URL", "")
    )
    s3_bucket_name: str = field(
        default_factory=lambda: os.environ.get("S3_BUCKET_NAME", "")
    )


def load_config() -> AppConfig:
    """Read configuration from environment variables with sensible defaults."""
    return AppConfig(
        app_name=os.environ.get("APP_NAME", "dashboard"),
        host=os.environ.get("HOST", "0.0.0.0"),
        port=int(os.environ.get("PORT", "5000")),
        debug=os.environ.get("DEBUG", "false").lower() in ("true", "1"),
        testing=os.environ.get("TESTING", "false").lower() in ("true", "1"),
        jwt_secret_key=os.environ.get(
            "JWT_SECRET_KEY", "dev-unsafe-secret-change-in-prod"
        ),
        jwt_access_token_expires_minutes=int(
            os.environ.get("JWT_ACCESS_TOKEN_EXPIRES_MINUTES", "15")
        ),
        jwt_refresh_token_expires_days=int(
            os.environ.get("JWT_REFRESH_TOKEN_EXPIRES_DAYS", "30")
        ),
        database_url=os.environ.get(
            "DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/dashboard"
        ),
        db_pool_size=int(os.environ.get("DB_POOL_SIZE", "5")),
        db_max_overflow=int(os.environ.get("DB_MAX_OVERFLOW", "10")),
        db_pool_timeout=int(os.environ.get("DB_POOL_TIMEOUT", "30")),
        specs_output_dir=os.environ.get("SPECS_OUTPUT_DIR", "./specs_output"),
        specs_dir=os.environ.get("SPECS_DIR", "../specs"),
        specs_folder_dir=os.environ.get("SPECS_FOLDER_DIR", "./specs"),
        completed_specs_path=os.environ.get(
            "COMPLETED_SPECS_PATH", "./.architect/completed_specs.json"
        ),
        github_client_id=os.environ.get("GITHUB_CLIENT_ID", ""),
        github_client_secret=os.environ.get("GITHUB_CLIENT_SECRET", ""),
        github_redirect_uri=os.environ.get(
            "GITHUB_REDIRECT_URI", "http://localhost:3000/api/github/callback"
        ),
        cors_origins=os.environ.get("CORS_ORIGINS", ""),
        s3_bucket_name=os.environ.get("S3_BUCKET_NAME", ""),
        task_runner_url=os.environ.get("TASK_RUNNER_URL", ""),
        s3_bucket_name=os.environ.get("S3_BUCKET_NAME", ""),
    )
