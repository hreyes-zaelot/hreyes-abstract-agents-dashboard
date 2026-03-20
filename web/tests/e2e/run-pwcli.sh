#!/usr/bin/env bash
# run-pwcli.sh — E2E scenario runner for playwright-cli based tests
#
# Usage:
#   bash tests/e2e/run-pwcli.sh                  # run all scenarios
#   E2E_SCENARIOS="homepage.spec.sh" bash tests/e2e/run-pwcli.sh  # run selected
#
# Environment variables:
#   E2E_BASE_URL            Base URL for the running app (default: http://localhost:3000)
#   E2E_ARTIFACTS_DIR       Output dir for artifacts (default: .artifacts/playwright-cli)
#   E2E_SCENARIOS           Space-separated list of scenario filenames to run (default: all *.spec.sh)
#   E2E_APP_START_COMMAND   Command to start the web app (default: pnpm dev)
#   E2E_APP_START_TIMEOUT_SECONDS  Max seconds to wait for app readiness (default: 60)
#   E2E_APP_HEALTHCHECK_URL URL to poll for app readiness (default: $E2E_BASE_URL)
#   E2E_REUSE_SERVER        Set to "1" to skip auto-start and always reuse existing servers
#
# API server (optional — for monorepo setups with a backend):
#   E2E_API_START_COMMAND   Command to start the API server (e.g. "python main.py")
#   E2E_API_START_DIR       Working directory for the API server (e.g. "../api")
#   E2E_API_HEALTHCHECK_URL URL to poll for API readiness (default: http://localhost:5000)
#   E2E_API_START_TIMEOUT_SECONDS  Max seconds to wait for API readiness (default: 60)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

export E2E_BASE_URL="${E2E_BASE_URL:-http://localhost:3000}"
export E2E_ARTIFACTS_DIR="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}"
E2E_APP_START_COMMAND="${E2E_APP_START_COMMAND:-pnpm dev}"
E2E_APP_START_TIMEOUT_SECONDS="${E2E_APP_START_TIMEOUT_SECONDS:-60}"
E2E_APP_HEALTHCHECK_URL="${E2E_APP_HEALTHCHECK_URL:-$E2E_BASE_URL}"
E2E_REUSE_SERVER="${E2E_REUSE_SERVER:-0}"

# API server config (optional)
E2E_API_START_COMMAND="${E2E_API_START_COMMAND:-}"
E2E_API_START_DIR="${E2E_API_START_DIR:-}"
E2E_API_HEALTHCHECK_URL="${E2E_API_HEALTHCHECK_URL:-http://localhost:5000}"
E2E_API_START_TIMEOUT_SECONDS="${E2E_API_START_TIMEOUT_SECONDS:-60}"

APP_PID=""
API_PID=""
_app_started_by_runner=0
_api_started_by_runner=0

# ── Cleanup ────────────────────────────────────────────────────────────────────
cleanup() {
  if [ "$_app_started_by_runner" = "1" ] && [ -n "$APP_PID" ]; then
    echo "[e2e] Stopping web app (PID $APP_PID)..."
    kill "$APP_PID" 2>/dev/null || true
    wait "$APP_PID" 2>/dev/null || true
  fi
  if [ "$_api_started_by_runner" = "1" ] && [ -n "$API_PID" ]; then
    echo "[e2e] Stopping API server (PID $API_PID)..."
    kill "$API_PID" 2>/dev/null || true
    wait "$API_PID" 2>/dev/null || true
  fi
  # Safety net: kill any orphan processes still holding the ports
  local web_port="${E2E_BASE_URL##*:}"
  web_port="${web_port%%/*}"
  lsof -ti :"$web_port" | xargs kill 2>/dev/null || true
  if [ -n "$E2E_API_START_COMMAND" ]; then
    local api_port="${E2E_API_HEALTHCHECK_URL##*:}"
    api_port="${api_port%%/*}"
    lsof -ti :"$api_port" | xargs kill 2>/dev/null || true
  fi
}
trap cleanup EXIT

# ── Healthcheck helpers ───────────────────────────────────────────────────────
is_url_ready() {
  local url="$1"
  curl -s -o /dev/null -w "%{http_code}" "$url" 2>/dev/null | grep -qE "^[23]"
}

wait_for_url() {
  local url="$1"
  local timeout="$2"
  local label="$3"
  local elapsed=0
  echo "[e2e] Waiting for $label at $url (timeout: ${timeout}s)..."
  while ! is_url_ready "$url"; do
    if [ "$elapsed" -ge "$timeout" ]; then
      echo "[e2e] ERROR: $label did not become ready within ${timeout}s" >&2
      exit 1
    fi
    sleep 2
    elapsed=$((elapsed + 2))
  done
  echo "[e2e] $label is ready at $url"
}

# ── Start API server (if configured) ─────────────────────────────────────────
if [ -n "$E2E_API_START_COMMAND" ]; then
  if [ "$E2E_REUSE_SERVER" = "1" ] || is_url_ready "$E2E_API_HEALTHCHECK_URL"; then
    echo "[e2e] Reusing existing API server at $E2E_API_HEALTHCHECK_URL"
  else
    api_dir="${E2E_API_START_DIR:-.}"
    echo "[e2e] Starting API: $E2E_API_START_COMMAND (dir: $api_dir)"
    (cd "$api_dir" && eval "$E2E_API_START_COMMAND") &
    API_PID=$!
    _api_started_by_runner=1
    wait_for_url "$E2E_API_HEALTHCHECK_URL" "$E2E_API_START_TIMEOUT_SECONDS" "API server"
  fi
fi

# ── Start web app ─────────────────────────────────────────────────────────────
if [ "$E2E_REUSE_SERVER" = "1" ] || is_url_ready "$E2E_APP_HEALTHCHECK_URL"; then
  echo "[e2e] Reusing existing server at $E2E_BASE_URL"
else
  echo "[e2e] Starting app: $E2E_APP_START_COMMAND"
  eval "$E2E_APP_START_COMMAND" &
  APP_PID=$!
  _app_started_by_runner=1
  wait_for_url "$E2E_APP_HEALTHCHECK_URL" "$E2E_APP_START_TIMEOUT_SECONDS" "web app"
fi

# ── Discover scenarios ─────────────────────────────────────────────────────────
if [ -n "${E2E_SCENARIOS:-}" ]; then
  # Explicit list — resolve relative to e2e dir
  SCENARIO_FILES=()
  for s in $E2E_SCENARIOS; do
    SCENARIO_FILES+=("$SCRIPT_DIR/$s")
  done
else
  # Discover all *.spec.sh files (excluding _lib/) — bash 3.2-compatible
  SCENARIO_FILES=()
  while IFS= read -r line; do
    SCENARIO_FILES+=("$line")
  done < <(find "$SCRIPT_DIR" -maxdepth 1 -name "*.spec.sh" | sort)
fi

if [ ${#SCENARIO_FILES[@]} -eq 0 ]; then
  echo "[e2e] No scenarios found in $SCRIPT_DIR"
  exit 0
fi

echo "[e2e] Running ${#SCENARIO_FILES[@]} scenario(s)..."

# ── Run scenarios ──────────────────────────────────────────────────────────────
PASSED=0
FAILED=0
FAILED_NAMES=()

for scenario in "${SCENARIO_FILES[@]}"; do
  name="$(basename "$scenario")"
  echo ""
  echo "[e2e] ── $name ──────────────────────────────────────────"
  if bash "$scenario"; then
    echo "[e2e] ✓ $name PASSED"
    PASSED=$((PASSED + 1))
  else
    echo "[e2e] ✗ $name FAILED" >&2
    FAILED=$((FAILED + 1))
    FAILED_NAMES+=("$name")
  fi
done

# ── Summary ────────────────────────────────────────────────────────────────────
echo ""
echo "[e2e] ══════════════════════════════════════════════════════"
echo "[e2e] Results: $PASSED passed, $FAILED failed (total $((PASSED + FAILED)))"
if [ ${#FAILED_NAMES[@]} -gt 0 ]; then
  echo "[e2e] Failed scenarios:"
  for f in "${FAILED_NAMES[@]}"; do
    echo "[e2e]   - $f"
  done
fi
echo "[e2e] ══════════════════════════════════════════════════════"

[ "$FAILED" -eq 0 ]
