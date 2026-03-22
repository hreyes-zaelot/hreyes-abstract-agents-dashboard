"""Integration tests for spec API endpoints."""

from __future__ import annotations

import time
from pathlib import Path
from unittest.mock import patch

import bcrypt
import pytest
import yaml
from flask.testing import FlaskClient

from src.app import create_app
from src.core.config import AppConfig
from src.core.database import db
from src.models.space import Space, SpaceMember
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


@pytest.fixture
def seed_space(app, seed_user):
    """Create a Space and add seed_user as member. Returns the Space.

    Uses the app context already held open by seed_user to avoid nested
    context conflicts when the test client makes HTTP requests.
    """
    # seed_user's with app.app_context() is still active, so db.session works here.
    user = db.session.execute(
        db.select(User).filter_by(email="test@example.com")
    ).scalar_one()
    space = Space(name="Test Space")
    db.session.add(space)
    db.session.flush()
    member = SpaceMember(user_id=user.id, space_id=space.id)
    db.session.add(member)
    db.session.commit()
    space_id = space.id
    yield space
    # Re-fetch and delete in a fresh context to avoid cross-session conflicts.
    # Delete SpaceMember first to satisfy FK constraints before deleting Space.
    with app.app_context():
        db.session.execute(
            db.delete(SpaceMember).where(SpaceMember.space_id == space_id)
        )
        to_delete = db.session.get(Space, space_id)
        if to_delete:
            db.session.delete(to_delete)
        db.session.commit()


@pytest.fixture
def space_headers(auth_headers: dict, seed_space) -> dict[str, str]:
    """Auth headers plus X-Space-Id for the test space."""
    return {**auth_headers, "X-Space-Id": str(seed_space.id)}


# ---------------------------------------------------------------------------
# POST /api/specs
# ---------------------------------------------------------------------------


def test_create_spec_success(
    client: FlaskClient, space_headers: dict, seed_user, seed_space
) -> None:
    """POST /api/specs with valid body and X-Space-Id returns 201 with space_id."""
    response = client.post(
        "/api/specs",
        json={"title": "Auth Flow", "content": "As a user..."},
        headers=space_headers,
    )
    assert response.status_code == 201
    data = response.get_json()
    assert data["id"]
    assert data["title"] == "Auth Flow"
    assert data["content"] == "As a user..."
    assert data["branch_name"] is None
    assert data["pipeline_status"] is None
    assert data["iteration_count"] == 0
    assert data["inner_steps_count"] == 0
    assert data["cost"] == 0.0
    assert data["created_at"]
    assert data["owner_id"] == str(seed_user.id)
    assert data["space_id"] == str(seed_space.id)
    assert "inner_steps" not in data


def test_create_spec_with_branch_name(
    client: FlaskClient, space_headers: dict, seed_user, seed_space
) -> None:
    """POST /api/specs with branch_name creates spec with branch and space_id."""
    response = client.post(
        "/api/specs",
        json={
            "title": "Auth Flow",
            "content": "As a user...",
            "branch_name": "spec/SP-15-auth-flow",
        },
        headers=space_headers,
    )
    assert response.status_code == 201
    data = response.get_json()
    assert data["branch_name"] == "spec/SP-15-auth-flow"
    assert data["space_id"] == str(seed_space.id)


def test_create_spec_without_branch_name_defaults_to_null(
    client: FlaskClient, space_headers: dict, seed_user
) -> None:
    """POST /api/specs without branch_name defaults to null."""
    response = client.post(
        "/api/specs",
        json={"title": "Auth Flow", "content": "As a user..."},
        headers=space_headers,
    )
    assert response.status_code == 201
    data = response.get_json()
    assert data["branch_name"] is None


def test_create_spec_requires_auth(client: FlaskClient) -> None:
    """POST /api/specs without auth returns 401."""
    response = client.post(
        "/api/specs",
        json={"title": "Auth Flow", "content": "As a user..."},
    )
    assert response.status_code == 401


def test_create_spec_with_figma_list(
    client: FlaskClient, space_headers: dict, seed_user
) -> None:
    """POST /api/specs with figma list returns 201 with figma in response."""
    response = client.post(
        "/api/specs",
        json={
            "title": "Design",
            "content": "...",
            "figma": [{"name": "Overview", "url": "https://figma.com/design/abc"}],
        },
        headers=space_headers,
    )
    assert response.status_code == 201
    data = response.get_json()
    assert isinstance(data["figma"], list)
    assert len(data["figma"]) == 1


def test_create_spec_figma_rejects_empty_name(
    client: FlaskClient, space_headers: dict, seed_user
) -> None:
    response = client.post(
        "/api/specs",
        json={
            "title": "X",
            "content": "Y",
            "figma": [{"name": "", "url": "https://figma.com/..."}],
        },
        headers=space_headers,
    )
    assert response.status_code == 422


def test_create_spec_figma_rejects_empty_url(
    client: FlaskClient, space_headers: dict, seed_user
) -> None:
    response = client.post(
        "/api/specs",
        json={"title": "X", "content": "Y", "figma": [{"name": "Design", "url": ""}]},
        headers=space_headers,
    )
    assert response.status_code == 422


def test_create_spec_with_empty_figma_list(
    client: FlaskClient, space_headers: dict, seed_user
) -> None:
    response = client.post(
        "/api/specs",
        json={"title": "X", "content": "Y", "figma": []},
        headers=space_headers,
    )
    assert response.status_code == 201


def test_create_spec_with_null_figma(
    client: FlaskClient, space_headers: dict, seed_user
) -> None:
    response = client.post(
        "/api/specs",
        json={"title": "X", "content": "Y", "figma": None},
        headers=space_headers,
    )
    assert response.status_code == 201


# ---------------------------------------------------------------------------
# GET /api/specs
# ---------------------------------------------------------------------------


def test_list_specs_returns_ordered_list(
    app, client: FlaskClient, space_headers: dict, seed_user, seed_space
) -> None:
    """GET /api/specs returns list ordered by created_at DESC filtered by space."""
    with app.app_context():
        for i in range(3):
            spec = Spec(
                title=f"Spec {i}",
                content=f"Content {i}",
                owner_id=seed_user.id,
                space_id=seed_space.id,
            )
            db.session.add(spec)
            db.session.commit()
            time.sleep(0.01)

    response = client.get("/api/specs", headers=space_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert isinstance(data, list)
    assert len(data) == 3
    assert data[0]["title"] == "Spec 2"
    assert data[2]["title"] == "Spec 0"
    for item in data:
        assert "branch_name" in item


def test_list_specs_with_cursor_pagination(
    app, client: FlaskClient, space_headers: dict, seed_user, seed_space
) -> None:
    """GET /api/specs?cursor=... returns specs older than the cursor."""
    created_ats = []
    with app.app_context():
        for i in range(5):
            spec = Spec(
                title=f"Spec {i}",
                content=f"Content {i}",
                owner_id=seed_user.id,
                space_id=seed_space.id,
            )
            db.session.add(spec)
            db.session.commit()
            time.sleep(0.01)
            created_ats.append(spec.created_at.isoformat())

    cursor = created_ats[2]
    response = client.get(f"/api/specs?cursor={cursor}&limit=2", headers=space_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert len(data) == 2
    for item in data:
        assert item["created_at"] < cursor


def test_list_specs_requires_auth(client: FlaskClient) -> None:
    response = client.get("/api/specs")
    assert response.status_code == 401


# ---------------------------------------------------------------------------
# GET /api/specs/<id>
# ---------------------------------------------------------------------------


def test_get_spec_returns_full_detail(
    app, client: FlaskClient, space_headers: dict, seed_user, seed_space
) -> None:
    with app.app_context():
        spec = Spec(
            title="Detail Spec",
            content="Full content here",
            owner_id=seed_user.id,
            space_id=seed_space.id,
            figma=None,
            sort=1,
            branch_name="spec/SP-15-detail",
        )
        db.session.add(spec)
        db.session.commit()
        spec_id = spec.id

    response = client.get(f"/api/specs/{spec_id}", headers=space_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data["id"] == spec_id
    assert data["title"] == "Detail Spec"
    assert data["branch_name"] == "spec/SP-15-detail"
    assert data["space_id"] == str(seed_space.id)


def test_get_spec_not_found(client: FlaskClient, space_headers: dict) -> None:
    response = client.get(
        "/api/specs/00000000-0000-0000-0000-000000000000",
        headers=space_headers,
    )
    assert response.status_code == 404


# ---------------------------------------------------------------------------
# Space scoping tests
# ---------------------------------------------------------------------------


def test_spec_scoping_creates_in_space_a_invisible_from_space_b(
    app, client: FlaskClient, auth_headers: dict, seed_user
) -> None:
    """Spec created in Space A is not visible when listing from Space B."""
    with app.app_context():
        user = db.session.execute(
            db.select(User).filter_by(email="test@example.com")
        ).scalar_one()

        space_a = Space(name="Space A")
        space_b = Space(name="Space B")
        db.session.add_all([space_a, space_b])
        db.session.flush()
        db.session.add(SpaceMember(user_id=user.id, space_id=space_a.id))
        db.session.add(SpaceMember(user_id=user.id, space_id=space_b.id))
        db.session.commit()
        space_a_id = str(space_a.id)
        space_b_id = str(space_b.id)

    # Create spec in Space A
    resp = client.post(
        "/api/specs",
        json={"title": "Space A Spec", "content": "content"},
        headers={**auth_headers, "X-Space-Id": space_a_id},
    )
    assert resp.status_code == 201
    spec_id = resp.get_json()["id"]

    # List from Space B — spec should NOT appear
    resp = client.get(
        "/api/specs",
        headers={**auth_headers, "X-Space-Id": space_b_id},
    )
    assert resp.status_code == 200
    ids = [s["id"] for s in resp.get_json()]
    assert spec_id not in ids


def test_space_id_returned_in_spec_response(
    client: FlaskClient, space_headers: dict, seed_user, seed_space
) -> None:
    """space_id is returned in spec creation response matching X-Space-Id header."""
    resp = client.post(
        "/api/specs",
        json={"title": "Scoped Spec", "content": "content"},
        headers=space_headers,
    )
    assert resp.status_code == 201
    data = resp.get_json()
    assert data["space_id"] == str(seed_space.id)


# ---------------------------------------------------------------------------
# File creation tests (specs_dir)
# ---------------------------------------------------------------------------


def test_create_spec_writes_spec_file_with_yaml_frontmatter(
    client: FlaskClient,
    space_headers: dict,
    seed_user,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SPECS_DIR", str(tmp_path))
    response = client.post(
        "/api/specs",
        json={"title": "File Test", "content": "Spec content here"},
        headers=space_headers,
    )
    assert response.status_code == 201
    spec_id = response.get_json()["id"]
    spec_file = tmp_path / f"{spec_id}.spec"
    assert spec_file.exists()

    content = spec_file.read_text()
    parts = content.split("---")
    assert len(parts) >= 3
    frontmatter = yaml.safe_load(parts[1])
    assert frontmatter["id"] == spec_id
    assert frontmatter["title"] == "File Test"


def test_create_spec_succeeds_when_file_write_fails(
    client: FlaskClient,
    space_headers: dict,
    seed_user,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SPECS_DIR", str(tmp_path))
    with patch("os.makedirs", side_effect=PermissionError("Permission denied")):
        response = client.post(
            "/api/specs",
            json={"title": "Fail File", "content": "Some content"},
            headers=space_headers,
        )
    assert response.status_code == 201
    data = response.get_json()
    assert data["id"]
    assert data["title"] == "Fail File"


def test_spec_file_path_is_flat(
    client: FlaskClient,
    space_headers: dict,
    seed_user,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SPECS_DIR", str(tmp_path))
    response = client.post(
        "/api/specs",
        json={"title": "Path Test", "content": "path content"},
        headers=space_headers,
    )
    assert response.status_code == 201
    spec_id = response.get_json()["id"]
    expected_path = tmp_path / f"{spec_id}.spec"
    assert expected_path.exists()


def test_spec_file_frontmatter_includes_figma(
    client: FlaskClient,
    space_headers: dict,
    seed_user,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SPECS_DIR", str(tmp_path))
    response = client.post(
        "/api/specs",
        json={
            "title": "With Figma",
            "content": "Content",
            "figma": [
                {
                    "name": "Design overview",
                    "url": "https://figma.com/design/abc?node-id=1-1",
                }
            ],
        },
        headers=space_headers,
    )
    assert response.status_code == 201
    spec_id = response.get_json()["id"]
    spec_file = tmp_path / f"{spec_id}.spec"
    content = spec_file.read_text()
    parts = content.split("---")
    frontmatter = yaml.safe_load(parts[1])
    assert "figma" in frontmatter
    assert frontmatter["figma"][0]["name"] == "Design overview"


def test_spec_file_frontmatter_omits_figma_when_null(
    client: FlaskClient,
    space_headers: dict,
    seed_user,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SPECS_DIR", str(tmp_path))
    response = client.post(
        "/api/specs",
        json={"title": "No Figma", "content": "Content"},
        headers=space_headers,
    )
    assert response.status_code == 201
    spec_id = response.get_json()["id"]
    spec_file = tmp_path / f"{spec_id}.spec"
    content = spec_file.read_text()
    parts = content.split("---")
    frontmatter = yaml.safe_load(parts[1])
    assert "figma" not in frontmatter


def test_spec_file_content_matches(
    client: FlaskClient,
    space_headers: dict,
    seed_user,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SPECS_DIR", str(tmp_path))
    content_body = "# Heading\n\nBody text"
    response = client.post(
        "/api/specs",
        json={"title": "Content Match", "content": content_body},
        headers=space_headers,
    )
    assert response.status_code == 201
    spec_id = response.get_json()["id"]
    spec_file = tmp_path / f"{spec_id}.spec"
    file_text = spec_file.read_text()
    closing_delim = file_text.find("---\n\n")
    assert closing_delim != -1
    actual_content = file_text[closing_delim + len("---\n\n") :]
    assert actual_content == content_body


# ---------------------------------------------------------------------------
# GET /api/specs/folder
# ---------------------------------------------------------------------------


def test_list_folder_specs_returns_parsed_specs(
    app,
    client: FlaskClient,
    space_headers: dict,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SPECS_FOLDER_DIR", str(tmp_path))
    spec_content = (
        "---\nid: a1b2c3d4-0000-0000-0000-000000000001\n"
        "title: My Spec\nsort: 1\n---\n\nBody content"
    )
    (tmp_path / "my-spec.spec").write_text(spec_content)

    response = client.get("/api/specs/folder", headers=space_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert isinstance(data, list)
    assert len(data) == 1
    assert data[0]["id"] == "a1b2c3d4-0000-0000-0000-000000000001"


def test_list_folder_specs_empty_directory(
    client: FlaskClient, space_headers: dict, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("SPECS_FOLDER_DIR", "/nonexistent/path/to/specs")
    response = client.get("/api/specs/folder", headers=space_headers)
    assert response.status_code == 200
    assert response.get_json() == []


def test_list_folder_specs_derives_title_from_h1(
    app,
    client: FlaskClient,
    space_headers: dict,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SPECS_FOLDER_DIR", str(tmp_path))
    spec_content = (
        "---\nid: a1b2c3d4-0000-0000-0000-000000000002\n---\n\n# My Title\n\nBody"
    )
    (tmp_path / "my-feature.spec").write_text(spec_content)
    response = client.get("/api/specs/folder", headers=space_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data[0]["title"] == "My Title"


def test_list_folder_specs_uses_filename_when_no_title_no_h1(
    app,
    client: FlaskClient,
    space_headers: dict,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SPECS_FOLDER_DIR", str(tmp_path))
    spec_content = (
        "---\nid: a1b2c3d4-0000-0000-0000-000000000003\n---\n\nNo heading here."
    )
    (tmp_path / "my-feature.spec").write_text(spec_content)
    response = client.get("/api/specs/folder", headers=space_headers)
    data = response.get_json()
    assert data[0]["title"] == "my-feature"


def test_list_folder_specs_skips_unparseable_files(
    app,
    client: FlaskClient,
    space_headers: dict,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SPECS_FOLDER_DIR", str(tmp_path))
    (tmp_path / "valid.spec").write_text(
        "---\nid: a1b2c3d4-0000-0000-0000-000000000004\ntitle: Valid\n---\nBody"
    )
    (tmp_path / "invalid.spec").write_text("no frontmatter here")
    response = client.get("/api/specs/folder", headers=space_headers)
    data = response.get_json()
    assert len(data) == 1
    assert data[0]["title"] == "Valid"


def test_list_folder_specs_requires_auth(client: FlaskClient) -> None:
    response = client.get("/api/specs/folder")
    assert response.status_code == 401


# ---------------------------------------------------------------------------
# GET /api/specs/completed
# ---------------------------------------------------------------------------


def test_list_completed_specs_returns_ids(
    client: FlaskClient,
    space_headers: dict,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    import json

    monkeypatch.setenv("COMPLETED_SPECS_PATH", str(tmp_path / "completed_specs.json"))
    (tmp_path / "completed_specs.json").write_text(json.dumps(["id1", "id2"]))
    response = client.get("/api/specs/completed", headers=space_headers)
    assert response.status_code == 200
    assert response.get_json() == ["id1", "id2"]


def test_list_completed_specs_missing_file(
    client: FlaskClient, space_headers: dict, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("COMPLETED_SPECS_PATH", "/nonexistent/completed_specs.json")
    response = client.get("/api/specs/completed", headers=space_headers)
    assert response.status_code == 200
    assert response.get_json() == []


def test_list_completed_specs_requires_auth(client: FlaskClient) -> None:
    response = client.get("/api/specs/completed")
    assert response.status_code == 401
