#!/usr/bin/env bash
# user-session-renews-after-token-expiry.spec.sh — E2E scenario: session renews transparently after access token expiry
#
# Covers: api/src/api/auth_routes.py api/src/services/auth_service.py web/src/api/fetch/fetch.ts web/src/store/auth.ts web/src/middleware.ts
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/session-renewal"
mkdir -p "$SCENARIO_ARTIFACTS"

# ---------------------------------------------------------------------------
# Setup: Create testuser@example.com with a space (idempotent — handles re-runs gracefully)
# ---------------------------------------------------------------------------

pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'Test User'); await page.fill('input[name=\"email\"]', 'testuser@example.com'); await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"
SETUP_PATH=$(pwcli eval "window.location.pathname")
if echo "$SETUP_PATH" | grep -q '"/create-space"'; then
  pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'Test Space'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"
fi
pwcli close

# ---------------------------------------------------------------------------
# AC1 — Session persists after access token expiry
# ---------------------------------------------------------------------------

pwcli open "$E2E_BASE_URL/login" --browser=chromium
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/login-page.yaml"

# ---------------------------------------------------------------------------
# AC1 — Session persists after access token expiry
# ---------------------------------------------------------------------------

# Fill login form with valid test credentials and submit
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', 'testuser@example.com'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"login-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Assert: user is on a protected page (not /login)
PATHNAME=$(pwcli eval "window.location.pathname")
if echo "$PATHNAME" | grep -qw '"/login"'; then
  echo "[session-renewal] FAIL AC1: still on /login after successful login" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-login.png"
  pwcli close
  exit 1
fi

pwcli snapshot --filename="$SCENARIO_ARTIFACTS/after-login.yaml"

# Wait for access token to expire (configured short expiry: JWT_ACCESS_TOKEN_EXPIRES_MINUTES=0.05 ≈ 3s)
sleep 6

# Navigate to a protected page to trigger a fresh request cycle
pwcli run-code "async page => { await page.goto('${E2E_BASE_URL}/specs'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Assert AC1: user is still on protected page — refresh happened silently
PATHNAME_AFTER_RENEWAL=$(pwcli eval "window.location.pathname")
if echo "$PATHNAME_AFTER_RENEWAL" | grep -qw '"/login"'; then
  echo "[session-renewal] FAIL AC1: redirected to /login after token expiry — silent refresh did not work" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-renewal.png"
  pwcli close
  exit 1
fi

pwcli snapshot --filename="$SCENARIO_ARTIFACTS/after-renewal.yaml"

# ---------------------------------------------------------------------------
# AC2 — Redirect to login when session cannot be renewed
# ---------------------------------------------------------------------------

# Clear access token cookie to simulate token removal
pwcli eval "document.cookie = 'specrun-auth-token=; max-age=0; path=/'"

# Clear all localStorage to remove any in-memory refresh token state
pwcli run-code "async page => { await page.evaluate(() => { localStorage.clear(); }); }"

# Reload to trigger a fresh request cycle with no valid tokens
pwcli run-code "async page => { await page.goto('${E2E_BASE_URL}/specs'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Assert AC2: user is redirected to /login
PATHNAME_REDIRECT=$(pwcli eval "window.location.pathname")
if ! echo "$PATHNAME_REDIRECT" | grep -qw '"/login"'; then
  echo "[session-renewal] FAIL AC2: expected redirect to /login but got $PATHNAME_REDIRECT" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-redirect.png"
  pwcli close
  exit 1
fi

pwcli screenshot --filename="$SCENARIO_ARTIFACTS/redirected-to-login.png"

pwcli close
echo "[session-renewal] PASS: all acceptance criteria verified"
