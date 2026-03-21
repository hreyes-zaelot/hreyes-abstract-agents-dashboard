"""Service encapsulating all GitHub API interaction.

Covers OAuth, repository listing, and pipeline status retrieval.
"""

from __future__ import annotations

import base64
import hashlib
import json
import logging
import time
from typing import Any

import requests

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# In-memory cache with TTL
# ---------------------------------------------------------------------------

_cache: dict[str, tuple[Any, float]] = {}
CACHE_TTL = 90  # seconds


def _cache_get(key: str) -> Any | None:
    if key in _cache:
        value, expires_at = _cache[key]
        if time.monotonic() < expires_at:
            return value
        del _cache[key]
    return None


def _cache_set(key: str, value: Any, ttl: int = CACHE_TTL) -> None:
    _cache[key] = (value, time.monotonic() + ttl)


def _make_cache_key(*parts: str) -> str:
    return hashlib.sha256("|".join(parts).encode()).hexdigest()[:24]


# ---------------------------------------------------------------------------
# GitHub API helpers
# ---------------------------------------------------------------------------

_GITHUB_ACCEPT = "application/vnd.github+json"
_GITHUB_API_VERSION = "2022-11-28"
_GITHUB_USER_AGENT = "SpecRun-Dashboard/1.0"


def _github_headers(access_token: str) -> dict[str, str]:
    return {
        "Authorization": f"Bearer {access_token}",
        "Accept": _GITHUB_ACCEPT,
        "X-GitHub-Api-Version": _GITHUB_API_VERSION,
        "User-Agent": _GITHUB_USER_AGENT,
    }


# ---------------------------------------------------------------------------
# Public functions
# ---------------------------------------------------------------------------


def exchange_code_for_token(code: str, client_id: str, client_secret: str) -> str:
    """Exchange a GitHub OAuth code for an access token.

    Returns the access_token string.
    Raises ValueError if the response contains an error.
    """
    resp = requests.post(
        "https://github.com/login/oauth/access_token",
        json={"client_id": client_id, "client_secret": client_secret, "code": code},
        headers={"Accept": "application/json", "User-Agent": _GITHUB_USER_AGENT},
        timeout=15,
    )
    resp.raise_for_status()
    data = resp.json()
    if "error" in data:
        msg = data.get("error_description", data["error"])
        raise ValueError(f"GitHub token exchange error: {msg}")
    return data["access_token"]


def get_user_info(access_token: str) -> str:
    """Fetch the GitHub username for the authenticated user.

    Returns the login (username) string.
    """
    resp = requests.get(
        "https://api.github.com/user",
        headers=_github_headers(access_token),
        timeout=15,
    )
    resp.raise_for_status()
    return resp.json()["login"]


def list_repositories(access_token: str) -> list[dict[str, Any]]:
    """Fetch accessible repositories for the authenticated user.

    Returns list of dicts with full_name, private, default_branch.
    """
    key = _make_cache_key(access_token[:8], "repos")
    cached = _cache_get(key)
    if cached is not None:
        return cached  # type: ignore[return-value]

    resp = requests.get(
        "https://api.github.com/user/repos",
        params={"type": "all", "sort": "updated", "per_page": 100},
        headers=_github_headers(access_token),
        timeout=15,
    )
    resp.raise_for_status()
    raw = resp.json()
    result = [
        {
            "full_name": r["full_name"],
            "private": r["private"],
            "default_branch": r["default_branch"],
        }
        for r in raw
    ]
    _cache_set(key, result)
    return result


def _parse_spec_id_from_branch(branch_name: str) -> str | None:
    """Extract spec_id from branch names matching spec/{spec_id}-... pattern.

    E.g. "spec/SP-01-some-description" -> "SP-01"
    """
    if not branch_name.startswith("spec/"):
        return None
    rest = branch_name[len("spec/"):]
    # spec_id is everything up to the first hyphen after the "SP-XX" portion
    # Pattern: SP-NN (two-letter prefix, dash, digits)
    import re

    match = re.match(r"^([A-Z]+-\d+)-", rest)
    if match:
        return match.group(1)
    return None


def _fetch_file_content(
    access_token: str,
    repo_full_name: str,
    branch: str,
    file_path: str,
) -> dict[str, Any] | None:
    """Fetch and decode a JSON file from the GitHub contents API.

    Returns parsed dict, or None if the file is not found (404).
    """
    key = _make_cache_key(access_token[:8], repo_full_name, branch, file_path)
    cached = _cache_get(key)
    if cached is not None:
        return cached  # type: ignore[return-value]

    url = f"https://api.github.com/repos/{repo_full_name}/contents/{file_path}"
    resp = requests.get(
        url,
        params={"ref": branch},
        headers=_github_headers(access_token),
        timeout=15,
    )
    if resp.status_code == 404:
        return None
    resp.raise_for_status()
    content_b64 = resp.json().get("content", "")
    decoded = base64.b64decode(content_b64).decode("utf-8")
    result: dict[str, Any] = json.loads(decoded)
    _cache_set(key, result)
    return result


def _list_branches(access_token: str, repo_full_name: str) -> list[dict[str, Any]]:
    """List all branches in a repository."""
    key = _make_cache_key(access_token[:8], repo_full_name, "branches")
    cached = _cache_get(key)
    if cached is not None:
        return cached  # type: ignore[return-value]

    branches: list[dict[str, Any]] = []
    page = 1
    while True:
        resp = requests.get(
            f"https://api.github.com/repos/{repo_full_name}/branches",
            params={"per_page": 100, "page": page},
            headers=_github_headers(access_token),
            timeout=15,
        )
        resp.raise_for_status()
        batch = resp.json()
        if not batch:
            break
        branches.extend(batch)
        if len(batch) < 100:
            break
        page += 1

    _cache_set(key, branches)
    return branches


def get_specs_pipeline_summary(access_token: str, repo_full_name: str) -> dict[str, Any]:
    """Return pipeline summary data for all specs in the repository.

    Returns dict of spec_id -> {step, status, iteration}.
    """
    branches = _list_branches(access_token, repo_full_name)

    # Group branches by spec_id, keeping the most recently updated one
    spec_branches: dict[str, dict[str, Any]] = {}
    for branch in branches:
        name = branch["name"]
        spec_id = _parse_spec_id_from_branch(name)
        if spec_id is None:
            continue
        # GitHub returns branches sorted by name; we store first occurrence
        # (caller can sort by updated if needed — for now accept first match)
        if spec_id not in spec_branches:
            spec_branches[spec_id] = branch

    result: dict[str, Any] = {}
    for spec_id, branch in spec_branches.items():
        branch_name = branch["name"]
        pipeline_state = _fetch_file_content(
            access_token,
            repo_full_name,
            branch_name,
            ".architect/pipeline_state.json",
        )
        if pipeline_state is None:
            continue
        result[spec_id] = {
            "step": pipeline_state.get("step", ""),
            "status": pipeline_state.get("status", ""),
            "iteration": pipeline_state.get("iteration", 1),
        }

    return result


def get_spec_pipeline_detail(
    access_token: str,
    repo_full_name: str,
    spec_id: str,
) -> dict[str, Any] | None:
    """Return full pipeline detail for a single spec.

    Returns None if no matching branch is found.
    """
    branches = _list_branches(access_token, repo_full_name)

    # Find the branch for this spec
    matching_branch: dict[str, Any] | None = None
    for branch in branches:
        parsed = _parse_spec_id_from_branch(branch["name"])
        if f"spec/{spec_id}" == branch["name"][: len(f"spec/{spec_id}")]:
            print(branch["name"], branch["name"][: len(f"spec/{spec_id}")], f"spec/{spec_id}")
            matching_branch = branch
            break

    if matching_branch is None:
        return None

    branch_name = matching_branch["name"]

    # Fetch pipeline state
    pipeline_state = _fetch_file_content(
        access_token,
        repo_full_name,
        branch_name,
        ".architect/pipeline_state.json",
    )
    if pipeline_state is None:
        return None

    # Fetch step result files
    STEP_NAMES = [
        "initialize",
        "load_specs",
        "load_state",
        "load_external_context",
        "plan",
        "generate_ab_files",
        "translate_ab_to_code",
        "validate_mapping",
        "lint_code",
        "fix_compilation_errors",
        "review_code",
        "test_and_fix",
        "install_and_start",
        "e2e_test_and_fix",
    ]

    step_results: dict[str, Any] = {}
    for i, step_name in enumerate(STEP_NAMES):
        num = str(i + 1).zfill(2)
        file_path = f".architect/steps/{num}_{step_name}_result.json"
        content = _fetch_file_content(access_token, repo_full_name, branch_name, file_path)
        step_results[step_name] = content

    # Fetch latest report
    report: dict[str, Any] | None = None
    try:
        reports_resp = requests.get(
            f"https://api.github.com/repos/{repo_full_name}/contents/.reports",
            params={"ref": branch_name},
            headers=_github_headers(access_token),
            timeout=15,
        )
        if reports_resp.status_code == 200:
            report_files = sorted(
                [f["name"] for f in reports_resp.json() if f["type"] == "file"],
                reverse=True,
            )
            if report_files:
                report = _fetch_file_content(
                    access_token,
                    repo_full_name,
                    branch_name,
                    f".reports/{report_files[0]}",
                )
    except Exception:  # noqa: BLE001
        logger.warning("Failed to fetch execution report for %s", spec_id)

    return {
        "pipeline_state": pipeline_state,
        "step_results": step_results,
        "report": report,
    }
