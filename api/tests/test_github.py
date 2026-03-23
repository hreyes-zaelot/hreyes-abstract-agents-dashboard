"""Integration tests for GitHub routes.

Covers OAuth flow, repository operations, pipeline status, branch commits, and branch listing.
Updated for space-scoped selected_repository.
"""

from __future__ import annotations

import hashlib
import hmac
from unittest.mock import patch
from urllib.parse import parse_qs, urlparse

import bcrypt
import pytest
from flask.testing import FlaskClient

from src.app import create_app
from src.core.config import AppConfig
from src.core.database import db
from src.models.space import Space, SpaceMember
from src.models.spec import Spec
from src.models.user import User


@pytest.fixture
def app():
    """Create Flask app configured for tests."""
    config = AppConfig(
        testing=True,
        debug=False,
        github_client_id="test-client-id",
        github_client_secret="test-client-secret",
        github_redirect_uri="http://localhost:3000/api/github/callback",
    )
    return create_app(config)


@pytest.fixture
def client(app) -> FlaskClient:
    with app.test_client() as test_client:
        yield test_client


@pytest.fixture
def seed_user(app):
    """Insert a user with no GitHub connection."""
    with app.app_context():
        password_hash = bcrypt.hashpw(b"correct-password", bcrypt.gensalt()).decode()
        user = User(
            name="Test User", email="test@example.com", password_hash=password_hash
        )
        db.session.add(user)
        db.session.commit()
        yield user
        db.session.delete(user)
        db.session.commit()


@pytest.fixture
def seed_user_with_github(app):
    """Insert a user with GitHub token and username (no selected_repository on user)."""
    with app.app_context():
        password_hash = bcrypt.hashpw(b"correct-password", bcrypt.gensalt()).decode()
        user = User(
            name="GitHub User",
            email="github@example.com",
            password_hash=password_hash,
            github_access_token="gho_test_token",
            github_username="octocat",
        )
        db.session.add(user)
        db.session.commit()
        yield user
        db.session.delete(user)
        db.session.commit()


@pytest.fixture
def seed_space_with_repo(app, seed_user_with_github):
    """Create a Space with selected_repository and add the github user as member."""
    # Re-fetch user using the context already held open by seed_user_with_github.
    user = db.session.execute(
        db.select(User).filter_by(email="github@example.com")
    ).scalar_one()
    space = Space(
        name="Test Space",
        selected_repository="octocat/my-project",
    )
    db.session.add(space)
    db.session.flush()
    member = SpaceMember(user_id=user.id, space_id=space.id)
    db.session.add(member)
    db.session.commit()
    space_id = space.id
    yield space
    with app.app_context():
        db.session.execute(
            db.delete(SpaceMember).where(SpaceMember.space_id == space_id)
        )
        to_delete = db.session.get(Space, space_id)
        if to_delete:
            db.session.delete(to_delete)
        db.session.commit()


@pytest.fixture
def seed_space_no_repo(app, seed_user_with_github):
    """Create a Space with NO selected_repository."""
    user = db.session.execute(
        db.select(User).filter_by(email="github@example.com")
    ).scalar_one()
    space = Space(name="Empty Space", selected_repository=None)
    db.session.add(space)
    db.session.flush()
    member = SpaceMember(user_id=user.id, space_id=space.id)
    db.session.add(member)
    db.session.commit()
    space_id = space.id
    yield space
    with app.app_context():
        db.session.execute(
            db.delete(SpaceMember).where(SpaceMember.space_id == space_id)
        )
        to_delete = db.session.get(Space, space_id)
        if to_delete:
            db.session.delete(to_delete)
        db.session.commit()


@pytest.fixture
def seed_space_for_user(app, seed_user):
    """Create a Space for the basic (non-github) user."""
    user = db.session.execute(
        db.select(User).filter_by(email="test@example.com")
    ).scalar_one()
    space = Space(name="User Space", selected_repository=None)
    db.session.add(space)
    db.session.flush()
    member = SpaceMember(user_id=user.id, space_id=space.id)
    db.session.add(member)
    db.session.commit()
    space_id = space.id
    yield space
    with app.app_context():
        db.session.execute(
            db.delete(SpaceMember).where(SpaceMember.space_id == space_id)
        )
        to_delete = db.session.get(Space, space_id)
        if to_delete:
            db.session.delete(to_delete)
        db.session.commit()


def _get_token(client: FlaskClient, email: str, password: str) -> str:
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200
    return resp.get_json()["access_token"]


# ---------------------------------------------------------------------------
# GET /api/github/status
# ---------------------------------------------------------------------------


def test_get_status_not_connected(client, seed_user, seed_space_for_user) -> None:
    """Status returns connected=false when no GitHub token, reads space from X-Space-Id."""
    token = _get_token(client, "test@example.com", "correct-password")
    response = client.get(
        "/api/github/status",
        headers={
            "Authorization": f"Bearer {token}",
            "X-Space-Id": str(seed_space_for_user.id),
        },
    )
    assert response.status_code == 200
    data = response.get_json()
    assert data["connected"] is False
    assert data["username"] is None
    assert data["selected_repository"] is None


def test_get_status_connected(
    client, seed_user_with_github, seed_space_with_repo
) -> None:
    """Status returns connected=true with space.selected_repository via X-Space-Id."""
    token = _get_token(client, "github@example.com", "correct-password")
    response = client.get(
        "/api/github/status",
        headers={
            "Authorization": f"Bearer {token}",
            "X-Space-Id": str(seed_space_with_repo.id),
        },
    )
    assert response.status_code == 200
    data = response.get_json()
    assert data["connected"] is True
    assert data["username"] == "octocat"
    assert data["selected_repository"] == "octocat/my-project"


# ---------------------------------------------------------------------------
# GET /api/github/connect
# ---------------------------------------------------------------------------


def test_get_connect_returns_oauth_url_with_hmac_state(client, seed_user, app) -> None:
    token = _get_token(client, "test@example.com", "correct-password")
    response = client.get(
        "/api/github/connect",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    data = response.get_json()
    assert "url" in data
    url = data["url"]
    assert "github.com/login/oauth/authorize" in url
    assert "test-client-id" in url
    assert "scope=repo" in url

    parsed = urlparse(url)
    params = parse_qs(parsed.query)
    state = params["state"][0]

    with app.app_context():
        jwt_secret = app.config.get("JWT_SECRET_KEY", "dev-secret")
        user_id = str(seed_user.id)
        expected_state = hmac.new(
            jwt_secret.encode(), user_id.encode(), hashlib.sha256
        ).hexdigest()
        assert state == expected_state


# ---------------------------------------------------------------------------
# GET /api/github/callback
# ---------------------------------------------------------------------------


def _make_state(app, user_id: str) -> str:
    with app.app_context():
        jwt_secret = app.config.get("JWT_SECRET_KEY", "dev-secret")
        return hmac.new(
            jwt_secret.encode(), user_id.encode(), hashlib.sha256
        ).hexdigest()


def test_callback_exchanges_code_and_returns_json(client, seed_user, app) -> None:
    token = _get_token(client, "test@example.com", "correct-password")
    state = _make_state(app, str(seed_user.id))

    with (
        patch("src.services.github_service.exchange_code_for_token") as mock_exchange,
        patch("src.services.github_service.get_user_info") as mock_user_info,
    ):
        mock_exchange.return_value = "gho_test_token"
        mock_user_info.return_value = "testuser"

        response = client.get(
            f"/api/github/callback?code=test_code&state={state}",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    data = response.get_json()
    assert data["message"] == "Connected"
    assert data["username"] == "testuser"

    with app.app_context():
        user = db.session.execute(
            db.select(User).filter_by(email="test@example.com")
        ).scalar_one_or_none()
        assert user.github_access_token == "gho_test_token"
        assert user.github_username == "testuser"


def test_callback_passes_client_credentials_to_service(client, seed_user, app) -> None:
    token = _get_token(client, "test@example.com", "correct-password")
    state = _make_state(app, str(seed_user.id))

    with (
        patch("src.services.github_service.exchange_code_for_token") as mock_exchange,
        patch("src.services.github_service.get_user_info") as mock_user_info,
    ):
        mock_exchange.return_value = "gho_test_token"
        mock_user_info.return_value = "testuser"
        client.get(
            f"/api/github/callback?code=test_code&state={state}",
            headers={"Authorization": f"Bearer {token}"},
        )

    mock_exchange.assert_called_once_with(
        "test_code",
        client_id="test-client-id",
        client_secret="test-client-secret",
    )


def test_callback_rejects_invalid_state(client, seed_user) -> None:
    token = _get_token(client, "test@example.com", "correct-password")
    response = client.get(
        "/api/github/callback?code=test_code&state=invalid_state_xyz",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 400


def test_callback_rejects_missing_state(client, seed_user) -> None:
    token = _get_token(client, "test@example.com", "correct-password")
    response = client.get(
        "/api/github/callback?code=test_code",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 400


def test_callback_rejects_missing_code(client, seed_user, app) -> None:
    token = _get_token(client, "test@example.com", "correct-password")
    state = _make_state(app, str(seed_user.id))
    response = client.get(
        f"/api/github/callback?state={state}",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 400


# ---------------------------------------------------------------------------
# POST /api/github/disconnect
# ---------------------------------------------------------------------------


def test_disconnect_clears_github_fields(client, seed_user_with_github, app) -> None:
    """Disconnect clears user.github_access_token and github_username. Space repo unchanged."""
    token = _get_token(client, "github@example.com", "correct-password")
    response = client.post(
        "/api/github/disconnect",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200

    with app.app_context():
        user = db.session.execute(
            db.select(User).filter_by(email="github@example.com")
        ).scalar_one_or_none()
        assert user.github_access_token is None
        assert user.github_username is None


# ---------------------------------------------------------------------------
# GET /api/github/repositories
# ---------------------------------------------------------------------------


def test_get_repositories_returns_list(client, seed_user_with_github) -> None:
    token = _get_token(client, "github@example.com", "correct-password")
    mock_repos = [
        {
            "full_name": "octocat/hello-world",
            "private": False,
            "default_branch": "main",
        },
    ]
    with patch("src.services.github_service.list_repositories") as mock_list:
        mock_list.return_value = mock_repos
        response = client.get(
            "/api/github/repositories",
            headers={"Authorization": f"Bearer {token}"},
        )
    assert response.status_code == 200
    data = response.get_json()
    assert isinstance(data, list)
    assert data[0]["full_name"] == "octocat/hello-world"


def test_get_repositories_requires_connection(client, seed_user) -> None:
    token = _get_token(client, "test@example.com", "correct-password")
    response = client.get(
        "/api/github/repositories",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 400


# ---------------------------------------------------------------------------
# PUT /api/github/repository
# ---------------------------------------------------------------------------


def test_put_repository_stores_selection_on_space(
    client, seed_user_with_github, seed_space_with_repo, app
) -> None:
    """PUT /api/github/repository updates Space.selected_repository (not User)."""
    token = _get_token(client, "github@example.com", "correct-password")
    response = client.put(
        "/api/github/repository",
        json={"full_name": "octocat/hello-world"},
        headers={
            "Authorization": f"Bearer {token}",
            "X-Space-Id": str(seed_space_with_repo.id),
        },
    )
    assert response.status_code == 200
    data = response.get_json()
    assert data["selected_repository"] == "octocat/hello-world"

    with app.app_context():
        space = db.session.get(Space, seed_space_with_repo.id)
        assert space.selected_repository == "octocat/hello-world"


def test_put_repository_rejects_empty_string(
    client, seed_user_with_github, seed_space_with_repo
) -> None:
    token = _get_token(client, "github@example.com", "correct-password")
    response = client.put(
        "/api/github/repository",
        json={"full_name": ""},
        headers={
            "Authorization": f"Bearer {token}",
            "X-Space-Id": str(seed_space_with_repo.id),
        },
    )
    assert response.status_code == 422


# ---------------------------------------------------------------------------
# GET /api/github/branches
# ---------------------------------------------------------------------------


def test_get_branches_returns_list(
    client, seed_user_with_github, seed_space_with_repo
) -> None:
    token = _get_token(client, "github@example.com", "correct-password")
    mock_branches = ["main", "develop", "feature/sp-16"]
    with patch("src.services.github_service.list_branches") as mock_list:
        mock_list.return_value = mock_branches
        response = client.get(
            "/api/github/branches",
            headers={
                "Authorization": f"Bearer {token}",
                "X-Space-Id": str(seed_space_with_repo.id),
            },
        )
    assert response.status_code == 200
    data = response.get_json()
    assert data == ["main", "develop", "feature/sp-16"]


def test_get_branches_requires_connection(client, seed_user) -> None:
    token = _get_token(client, "test@example.com", "correct-password")
    response = client.get(
        "/api/github/branches",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 400


def test_get_branches_requires_selected_repository(
    client, seed_user_with_github, seed_space_no_repo
) -> None:
    """Returns 400 when the Space has no selected_repository."""
    token = _get_token(client, "github@example.com", "correct-password")
    response = client.get(
        "/api/github/branches",
        headers={
            "Authorization": f"Bearer {token}",
            "X-Space-Id": str(seed_space_no_repo.id),
        },
    )
    assert response.status_code == 400


# ---------------------------------------------------------------------------
# GET /api/github/pipeline/specs
# ---------------------------------------------------------------------------


def test_get_pipeline_specs_returns_summary_with_tokens(
    client, seed_user_with_github, seed_space_with_repo
) -> None:
    token = _get_token(client, "github@example.com", "correct-password")
    mock_summary = {
        "sp-01-specs-dashboard": {
            "step": "final_report",
            "status": "SUCCESS",
            "iteration": 1,
            "total_tokens": 6559721,
            "total_cost_usd": 4.69,
        },
    }
    with patch("src.services.github_service.get_specs_pipeline_summary") as mock_fn:
        mock_fn.return_value = mock_summary
        response = client.get(
            "/api/github/pipeline/specs",
            headers={
                "Authorization": f"Bearer {token}",
                "X-Space-Id": str(seed_space_with_repo.id),
            },
        )
    assert response.status_code == 200
    data = response.get_json()
    assert "sp-01-specs-dashboard" in data
    assert data["sp-01-specs-dashboard"]["total_tokens"] == 6559721


# ---------------------------------------------------------------------------
# GET /api/github/specs/<spec_id>/commits
# ---------------------------------------------------------------------------


def test_get_spec_commits_returns_branch_commits(
    client, seed_user_with_github, seed_space_with_repo, app
) -> None:
    token = _get_token(client, "github@example.com", "correct-password")

    with app.app_context():
        user = db.session.execute(
            db.select(User).filter_by(email="github@example.com")
        ).scalar_one()
        spec = Spec(
            title="Branch Commits Spec",
            content="Spec content",
            owner_id=user.id,
            branch_name="spec/sp-15-branch-commits_sp-15-branch-commits",
        )
        db.session.add(spec)
        db.session.commit()
        spec_id = spec.id

    mock_data = {
        "commits": [
            {
                "sha": "abc123",
                "message": "[SUCCESS] plan - 35 files planned",
                "author": "Bot",
                "date": "2026-03-20T10:00:00Z",
                "is_pipeline_step": True,
                "parsed_status": "SUCCESS",
                "parsed_step_name": "plan",
                "parsed_description": "35 files planned",
                "file_metrics": {
                    "files_added": 5,
                    "files_modified": 0,
                    "files_deleted": 0,
                },
            }
        ],
        "summary": {
            "files_added": 5,
            "files_modified": 0,
            "files_deleted": 0,
            "total_tokens": 6559721,
            "input_tokens": 5000000,
            "output_tokens": 1559721,
            "total_cost_usd": 4.69,
            "tokens_by_skill": {"plan": 494199},
            "report_file": None,
            "pipeline_complete": True,
        },
    }
    with patch("src.services.github_service.get_branch_commits") as mock_fn:
        mock_fn.return_value = mock_data
        response = client.get(
            f"/api/github/specs/{spec_id}/commits",
            headers={
                "Authorization": f"Bearer {token}",
                "X-Space-Id": str(seed_space_with_repo.id),
            },
        )
    assert response.status_code == 200
    data = response.get_json()
    assert data["commits"][0]["sha"] == "abc123"
    assert data["summary"]["total_tokens"] == 6559721
    assert data["summary"]["pipeline_complete"] is True


def test_get_spec_commits_spec_without_branch_returns_404(
    client, seed_user_with_github, seed_space_with_repo, app
) -> None:
    token = _get_token(client, "github@example.com", "correct-password")
    with app.app_context():
        user = db.session.execute(
            db.select(User).filter_by(email="github@example.com")
        ).scalar_one()
        spec = Spec(title="No Branch Spec", content="content", owner_id=user.id)
        db.session.add(spec)
        db.session.commit()
        spec_id = spec.id

    response = client.get(
        f"/api/github/specs/{spec_id}/commits",
        headers={
            "Authorization": f"Bearer {token}",
            "X-Space-Id": str(seed_space_with_repo.id),
        },
    )
    assert response.status_code == 404


def test_get_spec_commits_spec_not_found_returns_404(
    client, seed_user_with_github, seed_space_with_repo
) -> None:
    token = _get_token(client, "github@example.com", "correct-password")
    response = client.get(
        "/api/github/specs/nonexistent-uuid-12345/commits",
        headers={
            "Authorization": f"Bearer {token}",
            "X-Space-Id": str(seed_space_with_repo.id),
        },
    )
    assert response.status_code == 404


def test_get_spec_commits_github_not_connected_returns_400(
    client, seed_user, seed_space_for_user, app
) -> None:
    token = _get_token(client, "test@example.com", "correct-password")
    with app.app_context():
        user = db.session.execute(
            db.select(User).filter_by(email="test@example.com")
        ).scalar_one()
        spec = Spec(
            title="GitHub Spec",
            content="Content",
            owner_id=user.id,
            branch_name="spec/sp-15-some-branch_sp-15-some-branch",
        )
        db.session.add(spec)
        db.session.commit()
        spec_id = spec.id

    response = client.get(
        f"/api/github/specs/{spec_id}/commits",
        headers={
            "Authorization": f"Bearer {token}",
            "X-Space-Id": str(seed_space_for_user.id),
        },
    )
    assert response.status_code == 400


# ---------------------------------------------------------------------------
# GET /api/github/branches/<branch_name>/spec-file
# ---------------------------------------------------------------------------


def test_get_branch_spec_file_found(
    client, seed_user_with_github, seed_space_with_repo
) -> None:
    """GET /branches/.../spec-file returns found spec file data."""
    token = _get_token(client, "github@example.com", "correct-password")
    mock_result = {
        "found": True,
        "file_path": "specs/sp-15-auth-flow.spec",
        "title": "Auth Flow",
        "content": "# Auth Flow\n\nAs a user...",
        "figmas": [{"name": "Overview", "url": "https://figma.com/design/abc"}],
    }
    with patch("src.services.github_service.get_spec_file_from_branch") as mock_fn:
        mock_fn.return_value = mock_result
        response = client.get(
            "/api/github/branches/spec%2Fsp-15-auth-flow_sp-15-auth-flow/spec-file",
            headers={
                "Authorization": f"Bearer {token}",
                "X-Space-Id": str(seed_space_with_repo.id),
            },
        )
    assert response.status_code == 200
    data = response.get_json()
    assert data["found"] is True
    assert data["title"] == "Auth Flow"
    assert data["file_path"] == "specs/sp-15-auth-flow.spec"
    assert isinstance(data["figmas"], list)
    assert len(data["figmas"]) == 1


def test_get_branch_spec_file_not_found(
    client, seed_user_with_github, seed_space_with_repo
) -> None:
    """GET /branches/.../spec-file returns found=false when file absent."""
    token = _get_token(client, "github@example.com", "correct-password")
    with patch("src.services.github_service.get_spec_file_from_branch") as mock_fn:
        mock_fn.return_value = {"found": False}
        response = client.get(
            "/api/github/branches/spec%2Fsp-99-no-file_sp-99-no-file/spec-file",
            headers={
                "Authorization": f"Bearer {token}",
                "X-Space-Id": str(seed_space_with_repo.id),
            },
        )
    assert response.status_code == 200
    data = response.get_json()
    assert data["found"] is False
    assert data.get("file_path") is None
    assert data.get("title") is None


def test_get_branch_spec_file_no_repo_selected(
    client, seed_user_with_github, seed_space_no_repo
) -> None:
    """GET /branches/.../spec-file returns 404 when space has no selected repo."""
    token = _get_token(client, "github@example.com", "correct-password")
    response = client.get(
        "/api/github/branches/spec%2Fsp-15-auth-flow_sp-15-auth-flow/spec-file",
        headers={
            "Authorization": f"Bearer {token}",
            "X-Space-Id": str(seed_space_no_repo.id),
        },
    )
    assert response.status_code == 404


def test_get_branch_spec_file_no_space_id(
    client, seed_user_with_github
) -> None:
    """GET /branches/.../spec-file returns 400 when X-Space-Id is missing."""
    token = _get_token(client, "github@example.com", "correct-password")
    response = client.get(
        "/api/github/branches/spec%2Fsp-15-auth-flow_sp-15-auth-flow/spec-file",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 400


def test_get_spec_commits_with_parent_branch(
    client, seed_user_with_github, seed_space_with_repo, app
) -> None:
    """GET /specs/<id>/commits passes parent_branch to service when query param given."""
    token = _get_token(client, "github@example.com", "correct-password")
    with app.app_context():
        user = db.session.execute(
            db.select(User).filter_by(email="github@example.com")
        ).scalar_one()
        spec = Spec(
            title="From Branch Spec",
            content="content",
            owner_id=user.id,
            branch_name="spec/sp-15-from-branch_sp-15-from-branch",
        )
        db.session.add(spec)
        db.session.commit()
        spec_id = spec.id

    mock_data = {
        "commits": [],
        "summary": {
            "files_added": 0,
            "files_modified": 0,
            "files_deleted": 0,
            "total_tokens": None,
            "input_tokens": None,
            "output_tokens": None,
            "total_cost_usd": None,
            "tokens_by_skill": None,
            "report_file": None,
            "pipeline_complete": False,
        },
    }
    with patch("src.services.github_service.get_branch_commits") as mock_fn:
        mock_fn.return_value = mock_data
        response = client.get(
            f"/api/github/specs/{spec_id}/commits?parent_branch=main",
            headers={
                "Authorization": f"Bearer {token}",
                "X-Space-Id": str(seed_space_with_repo.id),
            },
        )
    assert response.status_code == 200
    mock_fn.assert_called_once_with(
        "gho_test_token",
        "octocat/my-project",
        "spec/sp-15-from-branch_sp-15-from-branch",
        parent_branch="main",
    )


def test_get_spec_commits_without_parent_branch_backward_compatible(
    client, seed_user_with_github, seed_space_with_repo, app
) -> None:
    """GET /specs/<id>/commits without parent_branch passes None to service."""
    token = _get_token(client, "github@example.com", "correct-password")
    with app.app_context():
        user = db.session.execute(
            db.select(User).filter_by(email="github@example.com")
        ).scalar_one()
        spec = Spec(
            title="No Parent Spec",
            content="content",
            owner_id=user.id,
            branch_name="spec/sp-16-no-parent_sp-16-no-parent",
        )
        db.session.add(spec)
        db.session.commit()
        spec_id = spec.id

    mock_data = {
        "commits": [],
        "summary": {
            "files_added": 0,
            "files_modified": 0,
            "files_deleted": 0,
            "total_tokens": None,
            "input_tokens": None,
            "output_tokens": None,
            "total_cost_usd": None,
            "tokens_by_skill": None,
            "report_file": None,
            "pipeline_complete": False,
        },
    }
    with patch("src.services.github_service.get_branch_commits") as mock_fn:
        mock_fn.return_value = mock_data
        response = client.get(
            f"/api/github/specs/{spec_id}/commits",
            headers={
                "Authorization": f"Bearer {token}",
                "X-Space-Id": str(seed_space_with_repo.id),
            },
        )
    assert response.status_code == 200
    mock_fn.assert_called_once_with(
        "gho_test_token",
        "octocat/my-project",
        "spec/sp-16-no-parent_sp-16-no-parent",
        parent_branch=None,
    )


# ---------------------------------------------------------------------------
# JWT enforcement
# ---------------------------------------------------------------------------


def test_all_endpoints_require_jwt(client) -> None:
    endpoints = [
        ("GET", "/api/github/status"),
        ("GET", "/api/github/connect"),
        ("GET", "/api/github/callback"),
        ("POST", "/api/github/disconnect"),
        ("GET", "/api/github/repositories"),
        ("PUT", "/api/github/repository"),
        ("GET", "/api/github/pipeline/specs"),
        ("GET", "/api/github/specs/some-id/commits"),
        ("GET", "/api/github/branches"),
        ("GET", "/api/github/branches/spec%2Fsp-15-auth-flow_sp-15-auth-flow/spec-file"),
    ]
    for method, path in endpoints:
        response = client.open(path, method=method)
        assert (
            response.status_code == 401
        ), f"{method} {path} should return 401, got {response.status_code}"
