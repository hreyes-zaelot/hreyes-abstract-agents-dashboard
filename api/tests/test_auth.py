"""Integration tests for authentication endpoints."""

from __future__ import annotations

import bcrypt
import pytest
from flask.testing import FlaskClient

from src.app import create_app
from src.core.config import AppConfig
from src.core.database import db
from src.models.user import User


@pytest.fixture
def app():
    """Create Flask app configured for tests with an in-memory SQLite database."""
    config = AppConfig(testing=True, debug=False)
    return create_app(config)


@pytest.fixture
def client(app) -> FlaskClient:
    """Create Flask test client."""
    with app.test_client() as test_client:
        yield test_client


@pytest.fixture
def seed_user(app):
    """Insert a known user into the test database."""
    with app.app_context():
        password_hash = bcrypt.hashpw(b"correct-password", bcrypt.gensalt()).decode(
            "utf-8"
        )
        user = User(
            name="Test User",
            email="test@example.com",
            password_hash=password_hash,
        )
        db.session.add(user)
        db.session.commit()
        yield user
        db.session.delete(user)
        db.session.commit()


# ---------------------------------------------------------------------------
# POST /auth/login
# ---------------------------------------------------------------------------


def test_login_valid_credentials(client: FlaskClient, seed_user) -> None:
    """Login with correct credentials returns 200 with access_token, refresh_token, and user."""
    response = client.post(
        "/api/auth/login",
        json={"email": "test@example.com", "password": "correct-password"},
    )
    assert response.status_code == 200
    data = response.get_json()
    assert data["access_token"]
    assert data["refresh_token"]
    assert data["user"]["email"] == "test@example.com"
    assert data["user"]["id"]


def test_login_wrong_password(client: FlaskClient, seed_user) -> None:
    """Login with wrong password returns 401 AUTHENTICATION_ERROR."""
    response = client.post(
        "/api/auth/login",
        json={"email": "test@example.com", "password": "wrong-password"},
    )
    assert response.status_code == 401
    assert response.get_json()["code"] == "AUTHENTICATION_ERROR"


def test_login_nonexistent_email(client: FlaskClient) -> None:
    """Login with non-existent email returns 401 AUTHENTICATION_ERROR."""
    response = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "any"},
    )
    assert response.status_code == 401
    assert response.get_json()["code"] == "AUTHENTICATION_ERROR"


# ---------------------------------------------------------------------------
# POST /auth/register
# ---------------------------------------------------------------------------


def test_register_valid(client: FlaskClient) -> None:
    """Register with valid data returns 201 with access_token, refresh_token, and user."""
    response = client.post(
        "/api/auth/register",
        json={
            "name": "New User",
            "email": "new@example.com",
            "password": "strongpass123",
        },
    )
    assert response.status_code == 201
    data = response.get_json()
    assert data["access_token"]
    assert data["refresh_token"]
    assert data["user"]["name"] == "New User"
    assert data["user"]["email"] == "new@example.com"


def test_register_duplicate_email(client: FlaskClient, seed_user) -> None:
    """Register with existing email returns 409 DUPLICATE_RESOURCE."""
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Dup",
            "email": "test@example.com",
            "password": "pass12345",
        },
    )
    assert response.status_code == 409
    assert response.get_json()["code"] == "DUPLICATE_RESOURCE"


def test_register_short_password(client: FlaskClient) -> None:
    """Register with password shorter than 8 chars returns 422 VALIDATION_ERROR."""
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Short",
            "email": "short@example.com",
            "password": "ab",
        },
    )
    assert response.status_code == 422
    assert response.get_json()["code"] == "VALIDATION_ERROR"


# ---------------------------------------------------------------------------
# POST /auth/refresh
# ---------------------------------------------------------------------------


def test_refresh_valid(client: FlaskClient, seed_user) -> None:
    """Refresh with a valid refresh token returns 200 with a new access_token."""
    # First, login to obtain tokens
    login_response = client.post(
        "/api/auth/login",
        json={"email": "test@example.com", "password": "correct-password"},
    )
    assert login_response.status_code == 200
    login_data = login_response.get_json()
    original_access_token = login_data["access_token"]
    refresh_token = login_data["refresh_token"]

    # Exchange refresh token for a new access token
    response = client.post(
        "/api/auth/refresh",
        headers={"Authorization": f"Bearer {refresh_token}"},
    )
    assert response.status_code == 200
    data = response.get_json()
    assert data["access_token"]
    assert data["access_token"] != original_access_token


def test_refresh_invalid_token(client: FlaskClient) -> None:
    """Refresh with an invalid token returns 401 or 422."""
    response = client.post(
        "/api/auth/refresh",
        headers={"Authorization": "Bearer garbage-token-value"},
    )
    assert response.status_code in (401, 422)


def test_refresh_missing_token(client: FlaskClient) -> None:
    """Refresh without Authorization header returns 401."""
    response = client.post("/api/auth/refresh")
    assert response.status_code == 401
