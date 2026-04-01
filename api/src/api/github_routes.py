"""Flask blueprint for GitHub integration endpoints.

Covers OAuth flow, repository selection, pipeline status, branch commits, and branch listing.
"""

from __future__ import annotations

import hashlib
import hmac
import logging
from typing import Any
from urllib.parse import urlencode

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from pydantic import ValidationError

from src.core.database import db
from src.models.user import User
from src.repositories import space_repository, spec_repository
from src.services.github_service import _cache_get, _cache_set
from src.schemas.github import (
    BranchCommitsResponse,
    FigmaRefSchema,
    GitHubConnectResponse,
    GitHubRepositoryResponse,
    GitHubStatusResponse,
    SelectRepositoryRequest,
    SelectRepositoryResponse,
    SpecFileResponse,
)
from src.services import github_service

logger = logging.getLogger(__name__)

github_bp = Blueprint("github", __name__)


def _get_current_user() -> User | None:
    """Resolve the current user from JWT identity."""
    user_id = get_jwt_identity()
    return db.session.get(User, user_id)


def _make_state_token(user_id: str) -> str:
    """Generate a CSRF state token derived from the user ID and app secret key."""
    secret = current_app.config.get("JWT_SECRET_KEY", "dev-secret")
    return hmac.new(secret.encode(), user_id.encode(), hashlib.sha256).hexdigest()


def _verify_state_token(user_id: str, state: str) -> bool:
    """Verify a CSRF state token."""
    expected = _make_state_token(user_id)
    return hmac.compare_digest(expected, state)


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


@github_bp.get("/status")
@jwt_required()
def get_status() -> tuple[Any, int]:
    """Return GitHub connection status with space-scoped selected_repository."""
    user = _get_current_user()
    if user is None:
        return jsonify({"message": "User not found"}), 404

    selected_repository = None
    space_id = request.headers.get("X-Space-Id")
    if space_id:
        space = space_repository.get_space_by_id(space_id)
        if space:
            selected_repository = space.selected_repository

    response = GitHubStatusResponse(
        connected=user.github_access_token is not None,
        username=user.github_username,
        selected_repository=selected_repository,
    )
    return jsonify(response.model_dump()), 200


@github_bp.get("/connect")
@jwt_required()
def get_connect_url() -> tuple[Any, int]:
    """Generate a GitHub OAuth authorization URL."""
    user_id = get_jwt_identity()
    config = current_app.config.get("APP_CONFIG")

    client_id = config.github_client_id if config else ""
    redirect_uri = config.github_redirect_uri if config else ""

    state = _make_state_token(user_id)
    # Store state -> user_id mapping for callback validation (10-minute TTL)
    _cache_set(f"oauth_state:{state}", user_id, ttl=600)

    params = {
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "scope": "repo read:user",
        "state": state,
    }
    url = f"https://github.com/login/oauth/authorize?{urlencode(params)}"

    response = GitHubConnectResponse(url=url)
    return jsonify(response.model_dump()), 200


@github_bp.get("/callback")
def callback() -> Any:
    """Handle GitHub OAuth callback, exchange code, store token."""
    code = request.args.get("code")
    state = request.args.get("state")

    if not state:
        return jsonify({"message": "Missing state parameter"}), 400

    # Retrieve user_id from cached state token
    user_id = _cache_get(f"oauth_state:{state}")
    if not user_id:
        return jsonify({"message": "Invalid or expired state parameter"}), 400

    if not _verify_state_token(user_id, state):
        return jsonify({"message": "Invalid state parameter"}), 400

    if not code:
        return jsonify({"message": "Missing code parameter"}), 400

    try:
        config = current_app.config.get("APP_CONFIG")
        access_token = github_service.exchange_code_for_token(
            code,
            client_id=config.github_client_id if config else "",
            client_secret=config.github_client_secret if config else "",
        )
        username = github_service.get_user_info(access_token)
    except Exception as exc:
        logger.error("GitHub callback error: %s", exc)
        return jsonify({"message": "Failed to connect GitHub account"}), 502

    user = db.session.get(User, user_id)
    if user is None:
        return jsonify({"message": "User not found"}), 404

    user.github_access_token = access_token
    user.github_username = username
    db.session.commit()

    return jsonify({"message": "Connected", "username": username}), 200


@github_bp.post("/disconnect")
@jwt_required()
def disconnect() -> tuple[Any, int]:
    """Disconnect GitHub — clears user token and username only.

    Space.selected_repository is NOT cleared.
    """
    user = _get_current_user()
    if user is None:
        return jsonify({"message": "User not found"}), 404

    user.github_access_token = None
    user.github_username = None
    db.session.commit()

    return jsonify({"message": "GitHub account disconnected"}), 200


@github_bp.get("/repositories")
@jwt_required()
def get_repositories() -> tuple[Any, int]:
    """Return list of repositories accessible to the connected GitHub account."""
    user = _get_current_user()
    if user is None:
        return jsonify({"message": "User not found"}), 404

    if not user.github_access_token:
        return jsonify({"message": "GitHub account not connected"}), 400

    try:
        repos = github_service.list_repositories(user.github_access_token)
    except Exception as exc:
        logger.error("Failed to list repositories: %s", exc)
        return jsonify({"message": "Failed to fetch repositories from GitHub"}), 502

    result = [GitHubRepositoryResponse(**r).model_dump() for r in repos]
    return jsonify(result), 200


@github_bp.put("/repository")
@jwt_required()
def select_repository() -> tuple[Any, int]:
    """Store selected repository in the active Space (space-scoped)."""
    user = _get_current_user()
    if user is None:
        return jsonify({"message": "User not found"}), 404

    space_id = request.headers.get("X-Space-Id")
    if not space_id:
        return jsonify({"message": "X-Space-Id header required"}), 400

    space = space_repository.get_space_by_id(space_id)
    if space is None:
        return jsonify({"message": "Space not found"}), 404

    body = request.get_json(force=False)
    if body is None:
        return jsonify({"message": "Request body must be JSON"}), 400

    try:
        payload = SelectRepositoryRequest(**body)
    except ValidationError as exc:
        return (
            jsonify(
                {
                    "code": "VALIDATION_ERROR",
                    "message": "Invalid input",
                    "details": exc.errors(),
                }
            ),
            422,
        )

    space_repository.update_space(space, selected_repository=payload.full_name)

    response = SelectRepositoryResponse(selected_repository=payload.full_name)
    return jsonify(response.model_dump()), 200


@github_bp.get("/pipeline/specs")
@jwt_required()
def get_pipeline_specs() -> tuple[Any, int]:
    """Return pipeline summary — reads selected_repository from Space."""
    user = _get_current_user()
    if user is None:
        return jsonify({"message": "User not found"}), 404

    if not user.github_access_token:
        return jsonify({"message": "GitHub account not connected"}), 400

    space_id = request.headers.get("X-Space-Id")
    if not space_id:
        return jsonify({"message": "X-Space-Id header required"}), 400
    space = space_repository.get_space_by_id(space_id)
    if space is None or not space.selected_repository:
        return jsonify({"message": "No repository selected for this space"}), 400

    try:
        summary = github_service.get_specs_pipeline_summary(
            user.github_access_token, space.selected_repository
        )
    except Exception as exc:
        logger.error("Failed to fetch pipeline summary: %s", exc)
        return jsonify({"message": "Failed to fetch pipeline data from GitHub"}), 502

    return jsonify(summary), 200


@github_bp.get("/branches")
@jwt_required()
def get_branches() -> tuple[Any, int]:
    """List branches — reads selected_repository from Space."""
    user = _get_current_user()
    if user is None:
        return jsonify({"message": "User not found"}), 404

    if not user.github_access_token:
        return jsonify({"message": "GitHub account not connected"}), 400

    space_id = request.headers.get("X-Space-Id")
    if not space_id:
        return jsonify({"message": "X-Space-Id header required"}), 400
    space = space_repository.get_space_by_id(space_id)
    if space is None or not space.selected_repository:
        return jsonify({"message": "No repository selected for this space"}), 400

    try:
        branches = github_service.list_branches(
            user.github_access_token, space.selected_repository
        )
    except Exception as exc:
        logger.error("Failed to list branches: %s", exc)
        return jsonify({"message": "Failed to fetch branches from GitHub"}), 502

    return jsonify(branches), 200


@github_bp.get("/branches/<path:branch_name>/spec-file")
@jwt_required()
def get_branch_spec_file(branch_name: str) -> tuple[Any, int]:
    """Return the spec file from a given branch (space-scoped)."""
    user = _get_current_user()
    if user is None:
        return jsonify({"message": "User not found"}), 404

    space_id = request.headers.get("X-Space-Id")
    if not space_id:
        return jsonify({"message": "X-Space-Id header required"}), 400

    space = space_repository.get_space_by_id(space_id)
    if space is None or not space.selected_repository:
        return jsonify({"message": "No repository selected for this space"}), 404

    if not user.github_access_token:
        return jsonify({"message": "GitHub account not connected"}), 400

    owner, _, repo = space.selected_repository.partition("/")

    try:
        result = github_service.get_spec_file_from_branch(
            owner, repo, branch_name, user.github_access_token
        )
    except Exception as exc:
        logger.error(
            "Failed to fetch spec file from branch %s: %s", branch_name, exc
        )
        return jsonify({"message": "Failed to fetch spec file from GitHub"}), 502

    if not result.get("found"):
        return jsonify(SpecFileResponse(found=False).model_dump()), 200

    figmas = [
        FigmaRefSchema(**f) for f in (result.get("figmas") or [])
    ]
    response = SpecFileResponse(
        found=True,
        file_path=result.get("file_path"),
        title=result.get("title"),
        content=result.get("content"),
        figmas=figmas if figmas else None,
    )
    return jsonify(response.model_dump()), 200


@github_bp.get("/specs/<spec_id>/commits")
@jwt_required()
def get_spec_commits(spec_id: str) -> tuple[Any, int]:
    """Return branch commits — reads selected_repository from Space.

    Accepts optional query parameter: parent_branch (string).
    When provided, only commits diverging from parent_branch are returned.
    """
    user = _get_current_user()
    if user is None:
        return jsonify({"message": "User not found"}), 404

    if not user.github_access_token:
        return jsonify({"message": "GitHub account not connected"}), 400

    space_id = request.headers.get("X-Space-Id")
    if not space_id:
        return jsonify({"message": "X-Space-Id header required"}), 400
    space = space_repository.get_space_by_id(space_id)
    if space is None or not space.selected_repository:
        return jsonify({"message": "No repository selected for this space"}), 400

    spec = spec_repository.find_by_id(spec_id)
    if spec is None:
        return jsonify({"message": f"Spec {spec_id} not found"}), 404

    if not spec.branch_name:
        return jsonify({"message": "No branch associated with this spec"}), 404

    parent_branch: str | None = request.args.get("parent_branch", None)

    try:
        commits_data = github_service.get_branch_commits(
            user.github_access_token,
            space.selected_repository,
            spec.branch_name,
            parent_branch=parent_branch,
        )
    except Exception as exc:
        logger.error("Failed to fetch branch commits for spec %s: %s", spec_id, exc)
        return jsonify({"message": "Failed to fetch commits from GitHub"}), 502

    response = BranchCommitsResponse(**commits_data)
    return jsonify(response.model_dump()), 200
