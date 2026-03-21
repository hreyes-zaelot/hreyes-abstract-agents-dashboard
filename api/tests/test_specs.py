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
    assert data["branch_name"] is None
    assert data["pipeline_status"] is None
    assert data["iteration_count"] == 0
    assert data["inner_steps_count"] == 0
    assert data["cost"] == 0.0
    assert data["created_at"]
    assert data["owner_id"] == str(seed_user.id)
    assert "inner_steps" not in data


def test_create_spec_with_branch_name(
    client: FlaskClient, auth_headers: dict, seed_user
) -> None:
    """POST /api/specs with branch_name creates spec with branch."""
    response = client.post(
        "/api/specs",
        json={
            "title": "Auth Flow",
            "content": "As a user...",
            "branch_name": "spec/SP-15-auth-flow",
        },
        headers=auth_headers,
    )
    assert response.status_code == 201
    data = response.get_json()
    assert data["branch_name"] == "spec/SP-15-auth-flow"
    assert "inner_steps" not in data


def test_create_spec_without_branch_name_defaults_to_null(
    client: FlaskClient, auth_headers: dict, seed_user
) -> None:
    """POST /api/specs without branch_name defaults to null."""
    response = client.post(
        "/api/specs",
        json={"title": "Auth Flow", "content": "As a user..."},
        headers=auth_headers,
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
    client: FlaskClient, auth_headers: dict, seed_user
) -> None:
    """POST /api/specs with figma list returns 201 with figma in response."""
    response = client.post(
        "/api/specs",
        json={
            "title": "Design",
            "content": "...",
            "figma": [{"name": "Overview", "url": "https://figma.com/design/abc"}],
        },
        headers=auth_headers,
    )
    assert response.status_code == 201
    data = response.get_json()
    assert isinstance(data["figma"], list)
    assert len(data["figma"]) == 1
    assert data["figma"][0]["name"] == "Overview"
    assert data["figma"][0]["url"] == "https://figma.com/design/abc"


def test_create_spec_figma_rejects_empty_name(
    client: FlaskClient, auth_headers: dict, seed_user
) -> None:
    """POST /api/specs with figma entry having empty name returns 422."""
    response = client.post(
        "/api/specs",
        json={"title": "X", "content": "Y", "figma": [{"name": "", "url": "https://figma.com/..."}]},
        headers=auth_headers,
    )
    assert response.status_code == 422


def test_create_spec_figma_rejects_empty_url(
    client: FlaskClient, auth_headers: dict, seed_user
) -> None:
    """POST /api/specs with figma entry having empty url returns 422."""
    response = client.post(
        "/api/specs",
        json={"title": "X", "content": "Y", "figma": [{"name": "Design", "url": ""}]},
        headers=auth_headers,
    )
    assert response.status_code == 422


def test_create_spec_with_empty_figma_list(
    client: FlaskClient, auth_headers: dict, seed_user
) -> None:
    """POST /api/specs with figma as empty list returns 201."""
    response = client.post(
        "/api/specs",
        json={"title": "X", "content": "Y", "figma": []},
        headers=auth_headers,
    )
    assert response.status_code == 201


def test_create_spec_with_null_figma(
    client: FlaskClient, auth_headers: dict, seed_user
) -> None:
    """POST /api/specs with figma as null returns 201."""
    response = client.post(
        "/api/specs",
        json={"title": "X", "content": "Y", "figma": None},
        headers=auth_headers,
    )
    assert response.status_code == 201


# ---------------------------------------------------------------------------
# GET /api/specs
# ---------------------------------------------------------------------------


def test_list_specs_returns_ordered_list(
    app, client: FlaskClient, auth_headers: dict, seed_user
) -> None:
    """GET /api/specs returns list ordered by created_at DESC (most recent first)."""
    with app.app_context():
        for i in range(3):
            spec = Spec(
                title=f"Spec {i}",
                content=f"Content {i}",
                owner_id=seed_user.id,
            )
            db.session.add(spec)
            db.session.commit()
            time.sleep(0.01)  # ensure distinct created_at ordering

    response = client.get("/api/specs", headers=auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert isinstance(data, list)
    assert len(data) == 3
    # Most recent first
    assert data[0]["title"] == "Spec 2"
    assert data[2]["title"] == "Spec 0"
    # Verify branch_name is present in each item
    for item in data:
        assert "branch_name" in item
        assert "inner_steps" not in item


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
    """GET /api/specs/<id> returns full SpecDetailResponse with branch_name."""
    with app.app_context():
        spec = Spec(
            title="Detail Spec",
            content="Full content here",
            owner_id=seed_user.id,
            figma=None,
            sort=1,
            branch_name="spec/SP-15-detail",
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
    assert data["figma"] is None
    assert data["sort"] == 1
    assert data["depends_on"] is None
    assert data["branch_name"] == "spec/SP-15-detail"
    assert data["pipeline_status"] is None
    assert "inner_steps" not in data


def test_get_spec_not_found(client: FlaskClient, auth_headers: dict) -> None:
    """GET /api/specs/<non_existent_id> returns 404."""
    response = client.get(
        "/api/specs/00000000-0000-0000-0000-000000000000",
        headers=auth_headers,
    )
    assert response.status_code == 404


# ---------------------------------------------------------------------------
# File creation tests (specs_dir)
# ---------------------------------------------------------------------------


def test_create_spec_writes_spec_file_with_yaml_frontmatter(
    client: FlaskClient,
    auth_headers: dict,
    seed_user,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Creating a spec writes a .spec file to specs_dir with YAML frontmatter."""
    monkeypatch.setenv("SPECS_DIR", str(tmp_path))
    response = client.post(
        "/api/specs",
        json={"title": "File Test", "content": "Spec content here"},
        headers=auth_headers,
    )
    assert response.status_code == 201
    spec_id = response.get_json()["id"]
    spec_file = tmp_path / f"{spec_id}.spec"
    assert spec_file.exists()

    content = spec_file.read_text()
    parts = content.split("---")
    # parts[0] == '', parts[1] == YAML frontmatter, rest == body
    assert len(parts) >= 3
    frontmatter = yaml.safe_load(parts[1])
    assert frontmatter["id"] == spec_id
    assert frontmatter["title"] == "File Test"


def test_create_spec_succeeds_when_file_write_fails(
    client: FlaskClient,
    auth_headers: dict,
    seed_user,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Spec creation succeeds even when the file write raises an exception."""
    monkeypatch.setenv("SPECS_DIR", str(tmp_path))
    with patch("os.makedirs", side_effect=PermissionError("Permission denied")):
        response = client.post(
            "/api/specs",
            json={"title": "Fail File", "content": "Some content"},
            headers=auth_headers,
        )
    assert response.status_code == 201
    data = response.get_json()
    assert data["id"]
    assert data["title"] == "Fail File"


def test_spec_file_path_is_flat(
    client: FlaskClient,
    auth_headers: dict,
    seed_user,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Spec file is created at {specs_dir}/{spec_id}.spec (flat, no subdirectory)."""
    monkeypatch.setenv("SPECS_DIR", str(tmp_path))
    response = client.post(
        "/api/specs",
        json={"title": "Path Test", "content": "path content"},
        headers=auth_headers,
    )
    assert response.status_code == 201
    spec_id = response.get_json()["id"]
    expected_path = tmp_path / f"{spec_id}.spec"
    assert expected_path.exists(), f"Expected file at {expected_path}"


def test_spec_file_frontmatter_includes_figma(
    client: FlaskClient,
    auth_headers: dict,
    seed_user,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Spec file frontmatter includes figma entries when provided."""
    monkeypatch.setenv("SPECS_DIR", str(tmp_path))
    response = client.post(
        "/api/specs",
        json={
            "title": "With Figma",
            "content": "Content",
            "figma": [{"name": "Design overview", "url": "https://figma.com/design/abc?node-id=1-1"}],
        },
        headers=auth_headers,
    )
    assert response.status_code == 201
    spec_id = response.get_json()["id"]
    spec_file = tmp_path / f"{spec_id}.spec"
    content = spec_file.read_text()
    parts = content.split("---")
    frontmatter = yaml.safe_load(parts[1])
    assert "figma" in frontmatter
    assert isinstance(frontmatter["figma"], list)
    assert frontmatter["figma"][0]["name"] == "Design overview"
    assert frontmatter["figma"][0]["url"] == "https://figma.com/design/abc?node-id=1-1"


def test_spec_file_frontmatter_omits_figma_when_null(
    client: FlaskClient,
    auth_headers: dict,
    seed_user,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Spec file frontmatter omits figma key when figma is null."""
    monkeypatch.setenv("SPECS_DIR", str(tmp_path))
    response = client.post(
        "/api/specs",
        json={"title": "No Figma", "content": "Content"},
        headers=auth_headers,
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
    auth_headers: dict,
    seed_user,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Written file content section matches the spec content from the request."""
    monkeypatch.setenv("SPECS_DIR", str(tmp_path))
    content_body = "# Heading\n\nBody text"
    response = client.post(
        "/api/specs",
        json={"title": "Content Match", "content": content_body},
        headers=auth_headers,
    )
    assert response.status_code == 201
    spec_id = response.get_json()["id"]
    spec_file = tmp_path / f"{spec_id}.spec"
    file_text = spec_file.read_text()
    # Content appears after the closing --- delimiter and blank line
    closing_delim = file_text.find("---\n\n")
    assert closing_delim != -1
    actual_content = file_text[closing_delim + len("---\n\n"):]
    assert actual_content == content_body


# ---------------------------------------------------------------------------
# GET /api/specs/folder
# ---------------------------------------------------------------------------


def test_list_folder_specs_returns_parsed_specs(
    app, client: FlaskClient, auth_headers: dict, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """GET /api/specs/folder returns parsed specs from .spec files."""
    monkeypatch.setenv("SPECS_FOLDER_DIR", str(tmp_path))
    spec_content = (
        "---\nid: a1b2c3d4-0000-0000-0000-000000000001\n"
        "title: My Spec\nsort: 1\n---\n\nBody content"
    )
    (tmp_path / "my-spec.spec").write_text(spec_content)

    response = client.get("/api/specs/folder", headers=auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert isinstance(data, list)
    assert len(data) == 1
    assert data[0]["id"] == "a1b2c3d4-0000-0000-0000-000000000001"
    assert data[0]["title"] == "My Spec"
    assert data[0]["sort"] == 1


def test_list_folder_specs_empty_directory(
    client: FlaskClient, auth_headers: dict, monkeypatch: pytest.MonkeyPatch
) -> None:
    """GET /api/specs/folder with non-existent dir returns empty array."""
    monkeypatch.setenv("SPECS_FOLDER_DIR", "/nonexistent/path/to/specs")

    response = client.get("/api/specs/folder", headers=auth_headers)
    assert response.status_code == 200
    assert response.get_json() == []


def test_list_folder_specs_derives_title_from_h1(
    app, client: FlaskClient, auth_headers: dict, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """GET /api/specs/folder derives title from H1 when frontmatter has no title."""
    monkeypatch.setenv("SPECS_FOLDER_DIR", str(tmp_path))
    spec_content = "---\nid: a1b2c3d4-0000-0000-0000-000000000002\n---\n\n# My Title\n\nBody"
    (tmp_path / "my-feature.spec").write_text(spec_content)

    response = client.get("/api/specs/folder", headers=auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data[0]["title"] == "My Title"


def test_list_folder_specs_uses_filename_when_no_title_no_h1(
    app, client: FlaskClient, auth_headers: dict, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """GET /api/specs/folder uses filename stem when no title and no H1."""
    monkeypatch.setenv("SPECS_FOLDER_DIR", str(tmp_path))
    spec_content = "---\nid: a1b2c3d4-0000-0000-0000-000000000003\n---\n\nNo heading here."
    (tmp_path / "my-feature.spec").write_text(spec_content)

    response = client.get("/api/specs/folder", headers=auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data[0]["title"] == "my-feature"


def test_list_folder_specs_skips_unparseable_files(
    app, client: FlaskClient, auth_headers: dict, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """GET /api/specs/folder skips files without a valid id in frontmatter."""
    monkeypatch.setenv("SPECS_FOLDER_DIR", str(tmp_path))
    valid_content = "---\nid: a1b2c3d4-0000-0000-0000-000000000004\ntitle: Valid\n---\nBody"
    invalid_content = "no frontmatter here"
    (tmp_path / "valid.spec").write_text(valid_content)
    (tmp_path / "invalid.spec").write_text(invalid_content)

    response = client.get("/api/specs/folder", headers=auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert len(data) == 1
    assert data[0]["title"] == "Valid"


def test_list_folder_specs_requires_auth(client: FlaskClient) -> None:
    """GET /api/specs/folder without auth returns 401."""
    response = client.get("/api/specs/folder")
    assert response.status_code == 401


# ---------------------------------------------------------------------------
# GET /api/specs/completed
# ---------------------------------------------------------------------------


def test_list_completed_specs_returns_ids(
    client: FlaskClient, auth_headers: dict, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """GET /api/specs/completed returns array of spec IDs from JSON file."""
    import json

    monkeypatch.setenv("COMPLETED_SPECS_PATH", str(tmp_path / "completed_specs.json"))
    (tmp_path / "completed_specs.json").write_text(json.dumps(["id1", "id2"]))

    response = client.get("/api/specs/completed", headers=auth_headers)
    assert response.status_code == 200
    assert response.get_json() == ["id1", "id2"]


def test_list_completed_specs_missing_file(
    client: FlaskClient, auth_headers: dict, monkeypatch: pytest.MonkeyPatch
) -> None:
    """GET /api/specs/completed with missing file returns empty array."""
    monkeypatch.setenv("COMPLETED_SPECS_PATH", "/nonexistent/completed_specs.json")

    response = client.get("/api/specs/completed", headers=auth_headers)
    assert response.status_code == 200
    assert response.get_json() == []


def test_list_completed_specs_requires_auth(client: FlaskClient) -> None:
    """GET /api/specs/completed without auth returns 401."""
    response = client.get("/api/specs/completed")
    assert response.status_code == 401
