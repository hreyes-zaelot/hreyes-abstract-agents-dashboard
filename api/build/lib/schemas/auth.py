"""Pydantic schemas for authentication endpoints."""

from __future__ import annotations

from pydantic import BaseModel, field_validator


class LoginRequest(BaseModel):
    """Request body for POST /auth/login."""

    email: str
    password: str


class RegisterRequest(BaseModel):
    """Request body for POST /auth/register."""

    name: str
    email: str
    password: str

    @field_validator("password")
    @classmethod
    def password_min_length(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class UserResponse(BaseModel):
    """Serialized user profile returned to clients."""

    id: str
    email: str
    name: str
    created_at: str


class AuthResponse(BaseModel):
    """Response body for login and register endpoints."""

    access_token: str
    refresh_token: str
    user: UserResponse


class RefreshResponse(BaseModel):
    """Response body for the token refresh endpoint."""

    access_token: str
