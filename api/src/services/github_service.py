"""Service encapsulating all GitHub API interaction.

Covers OAuth, repository listing, pipeline status retrieval, branch commits,
branch listing, and spec file fetching.
Token and cost metrics are sourced exclusively from .architect/final_report_result.json.
"""

from __future__ import annotations

import base64
import hashlib
import json
import logging
import re
import time
from typing import Any

import requests
import yaml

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
# Pipeline steps
# ---------------------------------------------------------------------------

_PIPELINE_STEPS = [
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
    "final_report",
]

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


def list_branches(access_token: str, repo_full_name: str) -> list[str]:
    """List all branch names in the given repository.

    Returns a list of branch name strings.
    Paginates through all pages using the Link header.
    """
    raw_branches = _list_branches_raw(access_token, repo_full_name)
    return [b["name"] for b in raw_branches]


def branch_exists(repo_full_name: str, branch_name: str, access_token: str) -> bool:
    """Check if a specific branch exists in a repository.

    Returns True if the branch exists (HTTP 200), False if not found (HTTP 404).
    Raises RuntimeError for other non-2xx status codes.
    Uses short-TTL caching.
    """
    key = _make_cache_key(access_token[:8], repo_full_name, "branch_exists", branch_name)
    cached = _cache_get(key)
    if cached is not None:
        return cached  # type: ignore[return-value]

    resp = requests.get(
        f"https://api.github.com/repos/{repo_full_name}/branches/{branch_name}",
        headers=_github_headers(access_token),
        timeout=15,
    )
    if resp.status_code == 200:
        result = True
    elif resp.status_code == 404:
        result = False
    else:
        resp.raise_for_status()
        result = False  # unreachable but satisfies type checker

    _cache_set(key, result)
    return result


def get_specs_pipeline_summary(
    access_token: str, repo_full_name: str
) -> dict[str, Any]:
    """Return pipeline summary data for all specs in the repository.

    Returns dict of spec_id -> {step, status, iteration, total_tokens, total_cost_usd}.
    Fetches total_tokens and total_cost_usd from .architect/final_report_result.json.
    """
    branches = _list_branches_raw(access_token, repo_full_name)

    # Group branches by spec_id, keeping the most recently updated one
    spec_branches: dict[str, dict[str, Any]] = {}
    for branch in branches:
        name = branch["name"]
        spec_id = _parse_spec_id_from_branch(name)
        if spec_id is None:
            continue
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

        total_tokens: int | None = None
        total_cost_usd: float | None = None

        final_report = _fetch_file_content(
            access_token,
            repo_full_name,
            branch_name,
            ".architect/final_report_result.json",
        )
        if final_report is not None:
            metrics = final_report.get("metrics", {}) or {}
            total_tokens = metrics.get("total_tokens")
            total_cost_usd = metrics.get("total_cost_usd")

        result[spec_id] = {
            "step": pipeline_state.get("step", ""),
            "status": pipeline_state.get("status", ""),
            "iteration": pipeline_state.get("iteration", 1),
            "total_tokens": total_tokens,
            "total_cost_usd": total_cost_usd,
        }

    return result


def get_spec_file_from_branch(
    owner: str, repo: str, branch_name: str, token: str
) -> dict[str, Any]:
    """Fetch and parse a spec file from a given branch.

    Extracts spec_id from branch_name, fetches the file via GitHub Contents API,
    parses YAML frontmatter, and returns structured data.

    Returns dict with: found, file_path, title, content, figmas
    """
    # Extract spec_id from branch name: spec/{spec_id}-{spec_id}[-from-{dep}]
    spec_id = _parse_spec_id_from_branch(branch_name)
    if not spec_id:
        return {"found": False}
    file_path = f"specs/{spec_id}.spec"
    repo_full_name = f"{owner}/{repo}"

    url = f"https://api.github.com/repos/{repo_full_name}/contents/{file_path}"
    resp = requests.get(
        url,
        params={"ref": branch_name},
        headers=_github_headers(token),
        timeout=15,
    )

    if resp.status_code == 404:
        return {"found": False}

    resp.raise_for_status()

    content_b64 = resp.json().get("content", "")
    decoded = base64.b64decode(content_b64).decode("utf-8")

    # Parse YAML frontmatter
    title: str | None = None
    content_body: str = decoded
    figmas: list[dict[str, str]] = []

    if decoded.startswith("---"):
        end_idx = decoded.find("---", 3)
        if end_idx != -1:
            frontmatter_str = decoded[3:end_idx].strip()
            content_body = decoded[end_idx + 3 :].strip()
            try:
                frontmatter = yaml.safe_load(frontmatter_str) or {}
                title = frontmatter.get("title")
                raw_figmas = frontmatter.get("figma", []) or []
                figmas = [
                    {"name": str(f.get("name", "")), "url": str(f.get("url", ""))}
                    for f in raw_figmas
                    if isinstance(f, dict)
                ]
            except yaml.YAMLError:
                pass

    # Fall back to first H1 for title
    if not title:
        h1_match = re.search(r"^#\s+(.+)$", content_body, re.MULTILINE)
        if h1_match:
            title = h1_match.group(1).strip()

    return {
        "found": True,
        "file_path": file_path,
        "title": title,
        "content": content_body,
        "figmas": figmas,
    }


def get_branch_commits(
    access_token: str,
    repo_full_name: str,
    branch_name: str,
    parent_branch: str | None = None,
) -> dict[str, Any]:
    """Return branch commits with pipeline metrics for a given branch.

    When parent_branch is provided, uses GitHub Compare API to return only
    commits diverging from parent_branch.

    Token and cost metrics come exclusively from .architect/final_report_result.json.
    Each commit contains file_metrics (files_added, files_modified, files_deleted) only.
    The summary contains aggregated file metrics plus token/cost data from final_report.

    Returns a dict with:
      - commits: list of commit data
      - summary: aggregated metrics
    """
    if parent_branch:
        # Use GitHub Compare API to get only diverging commits
        compare_url = (
            f"https://api.github.com/repos/{repo_full_name}/compare/"
            f"{parent_branch}...{branch_name}"
        )
        resp = requests.get(
            compare_url,
            headers=_github_headers(access_token),
            timeout=15,
        )
        resp.raise_for_status()
        raw_commits = resp.json().get("commits", [])
        # Compare API returns commits in reverse order (oldest first); reverse for consistency
        raw_commits = list(reversed(raw_commits))
    else:
        resp = requests.get(
            f"https://api.github.com/repos/{repo_full_name}/commits",
            params={"sha": branch_name, "per_page": 100},
            headers=_github_headers(access_token),
            timeout=15,
        )
        resp.raise_for_status()
        raw_commits = resp.json()

    pipeline_step_set = set(_PIPELINE_STEPS)

    commits_out: list[dict[str, Any]] = []
    summary_files_added = 0
    summary_files_modified = 0
    summary_files_deleted = 0
    pipeline_complete = False

    for raw in raw_commits:
        sha = raw["sha"]
        message = raw["commit"]["message"]
        date = raw["commit"]["committer"]["date"]
        author = raw["commit"].get("author", {}).get("name", "unknown")

        parsed_status, step_name, parsed_description = _parse_commit_message(message)
        is_pipeline_step = step_name in pipeline_step_set if step_name else False

        file_metrics: dict[str, Any] | None = None

        if is_pipeline_step:
            # Check if this is the final_report commit
            if step_name == "final_report" and parsed_status == "SUCCESS":
                pipeline_complete = True

            # Fetch file metrics from commit detail
            files_added = 0
            files_modified = 0
            files_deleted = 0
            try:
                detail_resp = requests.get(
                    f"https://api.github.com/repos/{repo_full_name}/commits/{sha}",
                    headers=_github_headers(access_token),
                    timeout=15,
                )
                if detail_resp.status_code == 200:
                    detail = detail_resp.json()
                    files_list = detail.get("files", [])
                    for f in files_list:
                        status_val = f.get("status", "")
                        if status_val == "added":
                            files_added += 1
                        elif status_val == "removed":
                            files_deleted += 1
                        else:
                            files_modified += 1
            except Exception:  # noqa: BLE001
                logger.warning("Failed to fetch commit detail for sha %s", sha)

            file_metrics = {
                "files_added": files_added,
                "files_modified": files_modified,
                "files_deleted": files_deleted,
            }

            summary_files_added += files_added
            summary_files_modified += files_modified
            summary_files_deleted += files_deleted

        commits_out.append(
            {
                "sha": sha,
                "message": message,
                "author": author,
                "date": date,
                "is_pipeline_step": is_pipeline_step,
                "parsed_status": parsed_status,
                "parsed_step_name": step_name,
                "parsed_description": parsed_description,
                "file_metrics": file_metrics,
            }
        )

    # Fetch token/cost metrics from final_report_result.json
    total_tokens: int | None = None
    input_tokens: int | None = None
    output_tokens: int | None = None
    total_cost_usd: float | None = None
    tokens_by_skill: dict[str, int] | None = None
    report_file: str | None = None

    if pipeline_complete:
        final_report = _fetch_file_content(
            access_token,
            repo_full_name,
            branch_name,
            ".architect/final_report_result.json",
        )
        if final_report is not None:
            metrics = final_report.get("metrics", {}) or {}
            total_tokens = metrics.get("total_tokens")
            input_tokens = metrics.get("input_tokens")
            output_tokens = metrics.get("output_tokens")
            total_cost_usd = metrics.get("total_cost_usd")
            tokens_by_skill = metrics.get("tokens_by_skill")
            report_file = final_report.get("report_file")

    return {
        "commits": commits_out,
        "summary": {
            "files_added": summary_files_added,
            "files_modified": summary_files_modified,
            "files_deleted": summary_files_deleted,
            "total_tokens": total_tokens,
            "input_tokens": input_tokens,
            "output_tokens": output_tokens,
            "total_cost_usd": total_cost_usd,
            "tokens_by_skill": tokens_by_skill,
            "report_file": report_file,
            "pipeline_complete": pipeline_complete,
        },
    }


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------


def _parse_spec_id_from_branch(branch_name: str) -> str | None:
    """Extract spec_id from branch names matching spec/{spec_id}_{safe_name}[_from_{dep}].

    The architect names branches as spec/{spec_id}_{safe_name}[_from_{dep}],
    where underscore separates spec_id, safe_name, and the optional dependency.

    E.g. "spec/run-03-runs-dashboard_run-03-runs-dashboard_from_run-02-..." -> "run-03-runs-dashboard"
         "spec/sp-01-specs-dashboard_sp-01-specs-dashboard_from_sp-00-..."  -> "sp-01-specs-dashboard"
         "spec/setup-01-nextjs-setup_setup-01-nextjs-setup"                -> "setup-01-nextjs-setup"
    """
    if not branch_name.startswith("spec/"):
        return None
    rest = branch_name[len("spec/"):]
    idx = rest.find("_")
    if idx <= 0:
        return None
    return rest[:idx]


def _parse_commit_message(message: str) -> tuple[str | None, str | None, str | None]:
    """Parse a commit message against the pipeline pattern: [STATUS] step_name - description.

    Returns (status, step_name, description) if the pattern matches, else (None, None, None).
    """
    first_line = message.split("\n")[0].strip()
    match = re.match(r"^\[([A-Z]+)\]\s+(\w+)\s+-\s+(.+)$", first_line)
    if match:
        return match.group(1), match.group(2), match.group(3)
    return None, None, None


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


def _list_branches_raw(access_token: str, repo_full_name: str) -> list[dict[str, Any]]:
    """List all branches in a repository (returns raw branch objects)."""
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
