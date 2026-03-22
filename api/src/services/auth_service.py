"""Business logic for authentication (login, register, refresh)."""

from __future__ import annotations

import logging

import bcrypt
from flask_jwt_extended import create_access_token, create_refresh_token

from src.core.errors import (
    AuthenticationError,
    DuplicateResourceError,
    ResourceNotFoundError,
)
from src.repositories import user_repository
from src.schemas.auth import AuthResponse, RefreshResponse, UserResponse

logger = logging.getLogger(__name__)


def login(email: str, password: str) -> AuthResponse:
    """Authenticate a user and return JWT access and refresh tokens.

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
    refresh_token = create_refresh_token(identity=str(user.id))

    user_response = UserResponse(
        id=user.id,
        email=user.email,
        name=user.name,
        created_at=user.created_at.isoformat(),
    )

    return AuthResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=user_response,
    )


def register(name: str, email: str, password: str) -> AuthResponse:
    """Create a new user account and return JWT access and refresh tokens.

    Raises DuplicateResourceError if the email is already registered.
    Emits a structured audit log entry on success.
    """
    existing = user_repository.find_by_email(email)
    if existing is not None:
        raise DuplicateResourceError("Email already registered")

    password_hash = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode(
        "utf-8"
    )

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
    refresh_token = create_refresh_token(identity=str(user.id))

    user_response = UserResponse(
        id=user.id,
        email=user.email,
        name=user.name,
        created_at=user.created_at.isoformat(),
    )

    return AuthResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=user_response,
    )


def refresh(identity: str) -> RefreshResponse:
    """Issue a new access token for the given user identity.

    The identity is the user ID extracted from a validated refresh token.
    Raises ResourceNotFoundError if the user no longer exists.
    Does NOT issue a new refresh token — only the access token is rotated.
    """
    user = user_repository.find_by_id(identity)
    if user is None:
        raise ResourceNotFoundError("User not found")

    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={"email": user.email},
    )

    return RefreshResponse(access_token=access_token)
