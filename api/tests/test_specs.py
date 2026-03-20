"""Integration tests for spec API endpoints."""

from __future__ import annotations

import time
from pathlib import Path
from unittest.mock import patch

import bcrypt
import pytest
from flask.testing import FlaskClient

from src.app import create_app
from src.core.config import AppConfig
from src.core.database import db
from src.models.spec import Spec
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
    """Insert a known user and return the user object."""
    with app.app_context():
        password_hash = bcrypt.hashpw(
            b"correct-password", bcrypt.gensalt()
        ).decode("utf-8")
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


@pytest.fixture
def auth_token(client: FlaskClient, seed_user) -> str:
    """Login and return a valid access token."""
    response = client.post(
        "/api/auth/login",
        json={"email": "test@example.com", "password": "correct-password"},
    )
    assert response.status_code == 200
    return response.get_json()["access_token"]


@pytest.fixture
def auth_headers(auth_token: str) -> dict[str, str]:
    """Return Authorization header dict for authenticated requests."""
    return {"Authorization": f"Bearer {auth_token}"}


# ---------------------------------------------------------------------------
# POST /api/specs
# ---------------------------------------------------------------------------


def test_create_spec_success(client: FlaskClient, auth_headers: dict, seed_user) -> None:
    """POST /api/specs with valid body returns 201 with spec detail."""
    response = client.post(
        "/api/specs",
        json={"title": "Auth Flow", "content": "As a user..."},
        headers=auth_headers,
    )
    assert response.status_code == 201
    data = response.get_json()
    assert data["id"]
    assert data["title"] == "Auth Flow"
    assert data["content"] == "As a user..."
    assert data["pipeline_status"] is None
    assert data["iteration_count"] == 0
    assert data["inner_steps_count"] == 0
    assert data["cost"] == 0.0
    assert data["created_at"]
    assert data["owner_id"] == str(seed_user.id)
    assert data["inner_steps"] == []


def test_create_spec_requires_auth(client: FlaskClient) -> None:
    """POST /api/specs without auth returns 401."""
    response = client.post(
        "/api/specs",
        json={"title": "Auth Flow", "content": "As a user..."},
    )
    assert response.status_code == 401


# ---------------------------------------------------------------------------
# GET /api/specs
# ---------------------------------------------------------------------------


def test_list_specs_returns_ordered_list(
    app, client: FlaskClient, auth_headers: dict, seed_user
) -> None:
    """GET /api/specs returns list ordered by created_at DESC (most recent first)."""
    with app.app_context():
        specs = []
        for i in range(3):
            spec = Spec(
                title=f"Spec {i}",
                content=f"Content {i}",
                owner_id=seed_user.id,
            )
            db.session.add(spec)
            db.session.commit()
            time.sleep(0.01)  # ensure distinct created_at ordering
            specs.append(spec)

    response = client.get("/api/specs", headers=auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert isinstance(data, list)
    assert len(data) == 3
    # Most recent first
    assert data[0]["title"] == "Spec 2"
    assert data[2]["title"] == "Spec 0"


def test_list_specs_with_cursor_pagination(
    app, client: FlaskClient, auth_headers: dict, seed_user
) -> None:
    """GET /api/specs?cursor=... returns specs older than the cursor."""
    created_ats = []
    with app.app_context():
        for i in range(5):
            spec = Spec(
                title=f"Spec {i}",
                content=f"Content {i}",
                owner_id=seed_user.id,
            )
            db.session.add(spec)
            db.session.commit()
            time.sleep(0.01)
            created_ats.append(spec.created_at.isoformat())

    # cursor is created_at of the 3rd spec (index 2), limit=2
    cursor = created_ats[2]
    response = client.get(f"/api/specs?cursor={cursor}&limit=2", headers=auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    # Should return specs older than the 3rd: i.e., Spec 0 and Spec 1
    assert len(data) == 2
    for item in data:
        assert item["created_at"] < cursor


def test_list_specs_requires_auth(client: FlaskClient) -> None:
    """GET /api/specs without auth returns 401."""
    response = client.get("/api/specs")
    assert response.status_code == 401


# ---------------------------------------------------------------------------
# GET /api/specs/<id>
# ---------------------------------------------------------------------------


def test_get_spec_returns_full_detail(
    app, client: FlaskClient, auth_headers: dict, seed_user
) -> None:
    """GET /api/specs/<id> returns full SpecDetailResponse."""
    with app.app_context():
        spec = Spec(
            title="Detail Spec",
            content="Full content here",
            owner_id=seed_user.id,
            figma={"file_id": "abc"},
            sort=1,
        )
        db.session.add(spec)
        db.session.commit()
        spec_id = spec.id

    response = client.get(f"/api/specs/{spec_id}", headers=auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data["id"] == spec_id
    assert data["title"] == "Detail Spec"
    assert data["content"] == "Full content here"
    assert data["figma"] == {"file_id": "abc"}
    assert data["sort"] == 1
    assert data["depends_on"] is None
    assert data["inner_steps"] == []
    assert data["pipeline_status"] is None


def test_get_spec_not_found(client: FlaskClient, auth_headers: dict) -> None:
    """GET /api/specs/<non_existent_id> returns 404."""
    response = client.get(
        "/api/specs/00000000-0000-0000-0000-000000000000",
        headers=auth_headers,
    )
    assert response.status_code == 404


# ---------------------------------------------------------------------------
# File creation tests
# ---------------------------------------------------------------------------


def test_create_spec_writes_file(
    client: FlaskClient,
    auth_headers: dict,
    seed_user,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Creating a spec writes the content to {specs_output_dir}/sp-{id}/sp-{id}.md."""
    monkeypatch.setenv("SPECS_OUTPUT_DIR", str(tmp_path))
    response = client.post(
        "/api/specs",
        json={"title": "File Test", "content": "Spec content here"},
        headers=auth_headers,
    )
    assert response.status_code == 201
    spec_id = response.get_json()["id"]
    spec_file = tmp_path / f"sp-{spec_id}" / f"sp-{spec_id}.md"
    assert spec_file.exists()
    assert spec_file.read_text() == "Spec content here"


def test_create_spec_succeeds_when_file_write_fails(
    client: FlaskClient,
    auth_headers: dict,
    seed_user,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Spec creation succeeds even when the file write raises an exception."""
    monkeypatch.setenv("SPECS_OUTPUT_DIR", str(tmp_path))
    with patch("pathlib.Path.mkdir", side_effect=PermissionError("Permission denied")):
        response = client.post(
            "/api/specs",
            json={"title": "Fail File", "content": "Some content"},
            headers=auth_headers,
        )
    assert response.status_code == 201
    data = response.get_json()
    assert data["id"]
    assert data["title"] == "Fail File"


def test_spec_file_path_structure(
    client: FlaskClient,
    auth_headers: dict,
    seed_user,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Spec file is created at {specs_output_dir}/sp-{id}/sp-{id}.md."""
    monkeypatch.setenv("SPECS_OUTPUT_DIR", str(tmp_path))
    response = client.post(
        "/api/specs",
        json={"title": "Path Test", "content": "path content"},
        headers=auth_headers,
    )
    assert response.status_code == 201
    spec_id = response.get_json()["id"]
    expected_path = tmp_path / f"sp-{spec_id}" / f"sp-{spec_id}.md"
    assert expected_path.exists(), f"Expected file at {expected_path}"


def test_spec_file_content_matches(
    client: FlaskClient,
    auth_headers: dict,
    seed_user,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Written file content matches the spec content from the request exactly."""
    monkeypatch.setenv("SPECS_OUTPUT_DIR", str(tmp_path))
    content = "# Heading\n\nBody text"
    response = client.post(
        "/api/specs",
        json={"title": "Content Match", "content": content},
        headers=auth_headers,
    )
    assert response.status_code == 201
    spec_id = response.get_json()["id"]
    spec_file = tmp_path / f"sp-{spec_id}" / f"sp-{spec_id}.md"
    assert spec_file.read_text() == content
