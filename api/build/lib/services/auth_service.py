"""Business logic for authentication (login, register)."""

from __future__ import annotations

import logging

import bcrypt
from flask_jwt_extended import create_access_token

from src.core.errors import AuthenticationError, DuplicateResourceError
from src.repositories import user_repository
from src.schemas.auth import AuthResponse, UserResponse

logger = logging.getLogger(__name__)


def login(email: str, password: str) -> AuthResponse:
    """Authenticate a user and return a JWT access token.

    Raises AuthenticationError if the email does not exist or the
    password does not match the stored hash.
    """
    user = user_repository.find_by_email(email)
    if user is None or not bcrypt.checkpw(
        password.encode("utf-8"), user.password_hash.encode("utf-8")
    ):
        raise AuthenticationError("Invalid credentials")

    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={"email": user.email},
    )

    user_response = UserResponse(
        id=user.id,
        email=user.email,
        name=user.name,
        created_at=user.created_at.isoformat(),
    )

    return AuthResponse(access_token=access_token, user=user_response)


def register(name: str, email: str, password: str) -> AuthResponse:
    """Create a new user account and return a JWT access token.

    Raises DuplicateResourceError if the email is already registered.
    Emits a structured audit log entry on success.
    """
    existing = user_repository.find_by_email(email)
    if existing is not None:
        raise DuplicateResourceError("Email already registered")

    password_hash = bcrypt.hashpw(
        password.encode("utf-8"), bcrypt.gensalt()
    ).decode("utf-8")

    user = user_repository.create_user(
        name=name, email=email, password_hash=password_hash
    )

    logger.info(
        "action=create resource=user resource_id=%s",
        user.id,
    )

    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={"email": user.email},
    )

    user_response = UserResponse(
        id=user.id,
        email=user.email,
        name=user.name,
        created_at=user.created_at.isoformat(),
    )

    return AuthResponse(access_token=access_token, user=user_response)
