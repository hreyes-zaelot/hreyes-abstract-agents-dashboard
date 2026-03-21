"""Integration tests for GitHub routes.

Covers OAuth flow, repository operations, pipeline status, branch commits, and branch listing.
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
from src.models.spec import Spec
from src.models.user import User


@pytest.fixture
def app():
    """Create Flask app configured for tests with an in-memory SQLite database."""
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
    """Create Flask test client."""
    with app.test_client() as test_client:
        yield test_client


@pytest.fixture
def seed_user(app):
    """Insert a known user into the test database."""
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
def seed_user_with_github(app):
    """Insert a user with GitHub fields populated."""
    with app.app_context():
        password_hash = bcrypt.hashpw(
            b"correct-password", bcrypt.gensalt()
        ).decode("utf-8")
        user = User(
            name="GitHub User",
            email="github@example.com",
            password_hash=password_hash,
            github_access_token="gho_test_token",
            github_username="octocat",
            selected_repository="octocat/my-project",
        )
        db.session.add(user)
        db.session.commit()
        yield user
        db.session.delete(user)
        db.session.commit()


@pytest.fixture
def seed_user_with_github_no_repo(app):
    """Insert a user with GitHub token but no selected_repository."""
    with app.app_context():
        password_hash = bcrypt.hashpw(
            b"correct-password", bcrypt.gensalt()
        ).decode("utf-8")
        user = User(
            name="GitHub User No Repo",
            email="norepo@example.com",
            password_hash=password_hash,
            github_access_token="gho_test_token",
            github_username="octocat",
            selected_repository=None,
        )
        db.session.add(user)
        db.session.commit()
        yield user
        db.session.delete(user)
        db.session.commit()


def _get_access_token(client: FlaskClient, email: str, password: str) -> str:
    """Helper to login and return JWT access token."""
    resp = client.post(
        "/api/auth/login",
        json={"email": email, "password": password},
    )
    assert resp.status_code == 200, f"Login failed: {resp.get_json()}"
    return resp.get_json()["access_token"]


# ---------------------------------------------------------------------------
# GET /api/github/status
# ---------------------------------------------------------------------------


def test_get_status_not_connected(client: FlaskClient, seed_user) -> None:
    """Status endpoint returns connected=false when no GitHub token is set."""
    token = _get_access_token(client, "test@example.com", "correct-password")
    response = client.get(
        "/api/github/status",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    data = response.get_json()
    assert data["connected"] is False
    assert data["username"] is None
    assert data["selected_repository"] is None


def test_get_status_connected(client: FlaskClient, seed_user_with_github) -> None:
    """Status endpoint returns connected=true with username and repo when GitHub is linked."""
    token = _get_access_token(client, "github@example.com", "correct-password")
    response = client.get(
        "/api/github/status",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    data = response.get_json()
    assert data["connected"] is True
    assert data["username"] == "octocat"
    assert data["selected_repository"] == "octocat/my-project"


# ---------------------------------------------------------------------------
# GET /api/github/connect
# ---------------------------------------------------------------------------


def test_get_connect_returns_oauth_url_with_hmac_state(
    client: FlaskClient, seed_user, app
) -> None:
    """Connect endpoint returns OAuth URL with HMAC state tied to user ID."""
    token = _get_access_token(client, "test@example.com", "correct-password")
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
    assert "state=" in url

    # Extract state from URL and verify HMAC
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


def _make_state_token_for_test(app, user_id: str) -> str:
    """Compute the expected HMAC state token for a user in a test context."""
    with app.app_context():
        jwt_secret = app.config.get("JWT_SECRET_KEY", "dev-secret")
        return hmac.new(
            jwt_secret.encode(), user_id.encode(), hashlib.sha256
        ).hexdigest()


def test_callback_exchanges_code_and_returns_json(
    client: FlaskClient, seed_user, app
) -> None:
    """Callback endpoint exchanges code for token, stores it, and returns JSON 200."""
    token = _get_access_token(client, "test@example.com", "correct-password")
    state = _make_state_token_for_test(app, str(seed_user.id))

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

    # Verify DB was updated
    with app.app_context():
        user = db.session.execute(
            db.select(User).filter_by(email="test@example.com")
        ).scalar_one_or_none()
        assert user.github_access_token == "gho_test_token"
        assert user.github_username == "testuser"


def test_callback_passes_client_credentials_to_service(
    client: FlaskClient, seed_user, app
) -> None:
    """Callback forwards client_id and client_secret from config to the service."""
    token = _get_access_token(client, "test@example.com", "correct-password")
    state = _make_state_token_for_test(app, str(seed_user.id))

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


def test_callback_rejects_invalid_state(client: FlaskClient, seed_user) -> None:
    """Callback with invalid state returns HTTP 400."""
    token = _get_access_token(client, "test@example.com", "correct-password")
    response = client.get(
        "/api/github/callback?code=test_code&state=invalid_state_xyz",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 400
    data = response.get_json()
    assert "Invalid state parameter" in data["message"]


def test_callback_rejects_missing_state(client: FlaskClient, seed_user) -> None:
    """Callback with missing state returns HTTP 400."""
    token = _get_access_token(client, "test@example.com", "correct-password")
    response = client.get(
        "/api/github/callback?code=test_code",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 400
    data = response.get_json()
    assert "Invalid state parameter" in data["message"]


def test_callback_rejects_missing_code(client: FlaskClient, seed_user, app) -> None:
    """Callback with missing code returns HTTP 400."""
    token = _get_access_token(client, "test@example.com", "correct-password")
    state = _make_state_token_for_test(app, str(seed_user.id))
    response = client.get(
        f"/api/github/callback?state={state}",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 400
    data = response.get_json()
    assert "Missing code parameter" in data["message"]


# ---------------------------------------------------------------------------
# POST /api/github/disconnect
# ---------------------------------------------------------------------------


def test_disconnect_clears_github_fields(
    client: FlaskClient, seed_user_with_github, app
) -> None:
    """Disconnect endpoint clears GitHub fields and returns 200."""
    token = _get_access_token(client, "github@example.com", "correct-password")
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
        assert user.selected_repository is None


# ---------------------------------------------------------------------------
# GET /api/github/repositories
# ---------------------------------------------------------------------------


def test_get_repositories_returns_list(
    client: FlaskClient, seed_user_with_github
) -> None:
    """Repositories endpoint returns list when GitHub is connected."""
    token = _get_access_token(client, "github@example.com", "correct-password")

    mock_repos = [
        {"full_name": "octocat/hello-world", "private": False, "default_branch": "main"},
        {"full_name": "octocat/another-repo", "private": True, "default_branch": "main"},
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
    assert len(data) == 2
    assert data[0]["full_name"] == "octocat/hello-world"


def test_get_repositories_requires_connection(
    client: FlaskClient, seed_user
) -> None:
    """Repositories endpoint returns 400 when not connected."""
    token = _get_access_token(client, "test@example.com", "correct-password")
    response = client.get(
        "/api/github/repositories",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 400


# ---------------------------------------------------------------------------
# PUT /api/github/repository
# ---------------------------------------------------------------------------


def test_put_repository_stores_selection(
    client: FlaskClient, seed_user_with_github, app
) -> None:
    """Repository selection endpoint stores the selection and returns 200."""
    token = _get_access_token(client, "github@example.com", "correct-password")
    response = client.put(
        "/api/github/repository",
        json={"repository": "octocat/hello-world"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    data = response.get_json()
    assert data["selected_repository"] == "octocat/hello-world"

    with app.app_context():
        user = db.session.execute(
            db.select(User).filter_by(email="github@example.com")
        ).scalar_one_or_none()
        assert user.selected_repository == "octocat/hello-world"


def test_put_repository_rejects_empty_string(
    client: FlaskClient, seed_user_with_github
) -> None:
    """Repository selection endpoint returns 422 for empty repository string."""
    token = _get_access_token(client, "github@example.com", "correct-password")
    response = client.put(
        "/api/github/repository",
        json={"repository": ""},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 422


# ---------------------------------------------------------------------------
# GET /api/github/branches
# ---------------------------------------------------------------------------


def test_get_branches_returns_list(
    client: FlaskClient, seed_user_with_github
) -> None:
    """Branches endpoint returns list of branch name strings when connected."""
    token = _get_access_token(client, "github@example.com", "correct-password")

    mock_branches = ["main", "develop", "feature/sp-16"]

    with patch("src.services.github_service.list_branches") as mock_list:
        mock_list.return_value = mock_branches
        response = client.get(
            "/api/github/branches",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    data = response.get_json()
    assert isinstance(data, list)
    assert data == ["main", "develop", "feature/sp-16"]


def test_get_branches_requires_connection(
    client: FlaskClient, seed_user
) -> None:
    """Branches endpoint returns 400 when GitHub is not connected."""
    token = _get_access_token(client, "test@example.com", "correct-password")
    response = client.get(
        "/api/github/branches",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 400


def test_get_branches_requires_selected_repository(
    client: FlaskClient, seed_user_with_github_no_repo
) -> None:
    """Branches endpoint returns 400 when no repository is selected."""
    token = _get_access_token(client, "norepo@example.com", "correct-password")
    response = client.get(
        "/api/github/branches",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 400


# ---------------------------------------------------------------------------
# GET /api/github/pipeline/specs
# ---------------------------------------------------------------------------


def test_get_pipeline_specs_returns_summary_with_tokens(
    client: FlaskClient, seed_user_with_github
) -> None:
    """Pipeline specs endpoint returns summary dict with total_tokens and total_cost_usd."""
    token = _get_access_token(client, "github@example.com", "correct-password")

    mock_summary = {
        "SP-01": {
            "step": "final_report",
            "status": "SUCCESS",
            "iteration": 1,
            "total_tokens": 6559721,
            "total_cost_usd": 4.69,
        },
        "SP-02": {
            "step": "plan",
            "status": "RUNNING",
            "iteration": 1,
            "total_tokens": None,
            "total_cost_usd": None,
        },
    }

    with patch("src.services.github_service.get_specs_pipeline_summary") as mock_fn:
        mock_fn.return_value = mock_summary
        response = client.get(
            "/api/github/pipeline/specs",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    data = response.get_json()
    assert "SP-01" in data
    assert data["SP-01"]["step"] == "final_report"
    assert data["SP-01"]["total_tokens"] == 6559721
    assert data["SP-01"]["total_cost_usd"] == 4.69
    assert data["SP-02"]["total_tokens"] is None
    assert data["SP-02"]["total_cost_usd"] is None


# ---------------------------------------------------------------------------
# GET /api/github/specs/<spec_id>/commits
# ---------------------------------------------------------------------------


def test_get_spec_commits_returns_branch_commits(
    client: FlaskClient, seed_user_with_github, app
) -> None:
    """Commits endpoint returns commits with file_metrics and summary with tokens_by_skill."""
    token = _get_access_token(client, "github@example.com", "correct-password")

    with app.app_context():
        user = db.session.execute(
            db.select(User).filter_by(email="github@example.com")
        ).scalar_one_or_none()
        spec = Spec(
            title="Branch Commits Spec",
            content="Spec content",
            owner_id=user.id,
            branch_name="spec/SP-15-branch-commits",
        )
        db.session.add(spec)
        db.session.commit()
        spec_id = spec.id

    mock_commits_data = {
        "commits": [
            {
                "sha": "abc123",
                "message": "[SUCCESS] plan - 35 files planned",
                "author": "GitHub Bot",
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
            "tokens_by_skill": {"plan": 494199, "generate_ab_files": 686578},
            "report_file": None,
            "pipeline_complete": True,
        },
    }

    with patch("src.services.github_service.get_branch_commits") as mock_fn:
        mock_fn.return_value = mock_commits_data
        response = client.get(
            f"/api/github/specs/{spec_id}/commits",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    data = response.get_json()
    assert "commits" in data
    assert "summary" in data
    assert len(data["commits"]) == 1
    assert data["commits"][0]["sha"] == "abc123"
    assert data["commits"][0]["file_metrics"]["files_added"] == 5
    assert data["summary"]["total_tokens"] == 6559721
    assert data["summary"]["tokens_by_skill"]["plan"] == 494199
    assert data["summary"]["pipeline_complete"] is True


def test_get_spec_commits_spec_without_branch_returns_404(
    client: FlaskClient, seed_user_with_github, app
) -> None:
    """Commits endpoint returns 404 when spec has no branch_name."""
    token = _get_access_token(client, "github@example.com", "correct-password")

    with app.app_context():
        user = db.session.execute(
            db.select(User).filter_by(email="github@example.com")
        ).scalar_one_or_none()
        spec = Spec(
            title="No Branch Spec",
            content="Spec content",
            owner_id=user.id,
            branch_name=None,
        )
        db.session.add(spec)
        db.session.commit()
        spec_id = spec.id

    response = client.get(
        f"/api/github/specs/{spec_id}/commits",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 404
    data = response.get_json()
    assert "branch" in data["message"].lower() or "No branch" in data["message"]


def test_get_spec_commits_spec_not_found_returns_404(
    client: FlaskClient, seed_user_with_github
) -> None:
    """Commits endpoint returns 404 for non-existent spec ID."""
    token = _get_access_token(client, "github@example.com", "correct-password")
    response = client.get(
        "/api/github/specs/nonexistent-uuid-12345/commits",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 404


def test_get_spec_commits_github_not_connected_returns_400(
    client: FlaskClient, seed_user, app
) -> None:
    """Commits endpoint returns 400 when GitHub is not connected."""
    token = _get_access_token(client, "test@example.com", "correct-password")

    with app.app_context():
        user = db.session.execute(
            db.select(User).filter_by(email="test@example.com")
        ).scalar_one_or_none()
        spec = Spec(
            title="GitHub Spec",
            content="Content",
            owner_id=user.id,
            branch_name="spec/SP-15-some-branch",
        )
        db.session.add(spec)
        db.session.commit()
        spec_id = spec.id

    response = client.get(
        f"/api/github/specs/{spec_id}/commits",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 400


# ---------------------------------------------------------------------------
# JWT enforcement
# ---------------------------------------------------------------------------


def test_all_endpoints_require_jwt(client: FlaskClient) -> None:
    """All GitHub endpoints return 401 when no Authorization header is provided."""
    endpoints = [
        ("GET", "/api/github/status"),
        ("GET", "/api/github/connect"),
        ("GET", "/api/github/callback"),
        ("POST", "/api/github/disconnect"),
        ("GET", "/api/github/repositories"),
        ("PUT", "/api/github/repository"),
        ("GET", "/api/github/pipeline/specs"),
        ("GET", "/api/github/specs/some-spec-id/commits"),
        ("GET", "/api/github/branches"),
    ]

    for method, path in endpoints:
        response = client.open(path, method=method)
        assert response.status_code == 401, (
            f"{method} {path} should return 401 but got {response.status_code}"
        )
