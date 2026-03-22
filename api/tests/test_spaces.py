"""Integration tests for space API endpoints."""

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
    config = AppConfig(testing=True, debug=False)
    return create_app(config)


@pytest.fixture
def client(app) -> FlaskClient:
    with app.test_client() as test_client:
        yield test_client


@pytest.fixture
def seed_user(app):
    with app.app_context():
        password_hash = bcrypt.hashpw(b"correct-password", bcrypt.gensalt()).decode(
            "utf-8"
        )
        user = User(
            name="Test User", email="test@example.com", password_hash=password_hash
        )
        db.session.add(user)
        db.session.commit()
        yield user
        db.session.delete(user)
        db.session.commit()


@pytest.fixture
def auth_token(client, seed_user):
    resp = client.post(
        "/api/auth/login",
        json={"email": "test@example.com", "password": "correct-password"},
    )
    assert resp.status_code == 200
    return resp.get_json()["access_token"]


@pytest.fixture
def auth_headers(auth_token):
    return {"Authorization": f"Bearer {auth_token}"}


# POST /api/spaces


def test_create_space_success(client, auth_headers, seed_user):
    resp = client.post("/api/spaces", json={"name": "My Project"}, headers=auth_headers)
    assert resp.status_code == 201
    data = resp.get_json()
    assert data["id"]
    assert data["name"] == "My Project"
    assert data["environment_activation_command"] == "source venv/bin/activate"
    assert data["selected_repository"] is None


def test_create_space_with_all_fields(client, auth_headers, seed_user):
    resp = client.post(
        "/api/spaces",
        json={
            "name": "Full Project",
            "solution_directory": "/home/user/projects",
            "pipeline_entry_point": "/home/user/agents",
            "environment_activation_command": "source .venv/bin/activate",
        },
        headers=auth_headers,
    )
    assert resp.status_code == 201
    data = resp.get_json()
    assert data["solution_directory"] == "/home/user/projects"
    assert data["pipeline_entry_point"] == "/home/user/agents"


def test_create_space_requires_auth(client):
    resp = client.post("/api/spaces", json={"name": "Test"})
    assert resp.status_code == 401


def test_create_space_validates_name_required(client, auth_headers, seed_user):
    resp = client.post("/api/spaces", json={"name": ""}, headers=auth_headers)
    assert resp.status_code == 422


# GET /api/spaces


def test_list_spaces_returns_user_spaces(app, client, auth_headers, seed_user):
    client.post("/api/spaces", json={"name": "Space A"}, headers=auth_headers)
    client.post("/api/spaces", json={"name": "Space B"}, headers=auth_headers)
    resp = client.get("/api/spaces", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.get_json()
    assert isinstance(data, list)
    assert len(data) == 2
    names = {d["name"] for d in data}
    assert "Space A" in names
    assert "Space B" in names


def test_list_spaces_requires_auth(client):
    resp = client.get("/api/spaces")
    assert resp.status_code == 401


def test_list_spaces_returns_empty_when_none(client, auth_headers, seed_user):
    resp = client.get("/api/spaces", headers=auth_headers)
    assert resp.status_code == 200
    assert resp.get_json() == []


# GET /api/spaces/<id>


def test_get_space_returns_detail(app, client, auth_headers, seed_user):
    create_resp = client.post(
        "/api/spaces", json={"name": "Detail Space"}, headers=auth_headers
    )
    space_id = create_resp.get_json()["id"]
    resp = client.get(f"/api/spaces/{space_id}", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["id"] == space_id
    assert data["name"] == "Detail Space"


def test_get_space_requires_membership(app, client, seed_user):
    """A second user cannot access another user's space."""
    with app.app_context():
        password_hash = bcrypt.hashpw(b"password2", bcrypt.gensalt()).decode("utf-8")
        user2 = User(
            name="User 2", email="user2@example.com", password_hash=password_hash
        )
        db.session.add(user2)
        db.session.commit()

    # Create space as user1
    auth_resp = client.post(
        "/api/auth/login",
        json={"email": "test@example.com", "password": "correct-password"},
    )
    token1 = auth_resp.get_json()["access_token"]
    headers1 = {"Authorization": f"Bearer {token1}"}
    create_resp = client.post(
        "/api/spaces", json={"name": "Private Space"}, headers=headers1
    )
    space_id = create_resp.get_json()["id"]

    # Access as user2
    auth_resp2 = client.post(
        "/api/auth/login", json={"email": "user2@example.com", "password": "password2"}
    )
    token2 = auth_resp2.get_json()["access_token"]
    headers2 = {"Authorization": f"Bearer {token2}"}
    resp = client.get(f"/api/spaces/{space_id}", headers=headers2)
    assert resp.status_code == 403


# PATCH /api/spaces/<id>


def test_update_space_success(app, client, auth_headers, seed_user):
    create_resp = client.post(
        "/api/spaces", json={"name": "Original"}, headers=auth_headers
    )
    space_id = create_resp.get_json()["id"]
    resp = client.patch(
        f"/api/spaces/{space_id}", json={"name": "Updated"}, headers=auth_headers
    )
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["name"] == "Updated"


def test_update_space_requires_auth(client):
    resp = client.patch("/api/spaces/nonexistent", json={"name": "X"})
    assert resp.status_code == 401
