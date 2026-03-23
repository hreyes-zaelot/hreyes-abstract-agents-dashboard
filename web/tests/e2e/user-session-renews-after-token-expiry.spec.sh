#!/usr/bin/env bash
# user-session-renews-after-token-expiry.spec.sh — E2E scenario: session renews transparently after access token expiry
#
# Covers: web/src/api/fetch/fetch.ts web/src/store/auth.ts web/src/middleware.ts api/src/api/auth_routes.py api/src/services/auth_service.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/session-renewal"
mkdir -p "$SCENARIO_ARTIFACTS"
FAILED=0

# ---------------------------------------------------------------------------
# Scenario: Setup — Register user and establish session
# ---------------------------------------------------------------------------

scenario_setup() {
  pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
  pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'Test User'); await page.fill('input[name=\"email\"]', 'testuser@example.com'); await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"
  SETUP_PATH=$(pwcli eval "window.location.pathname")
  if echo "$SETUP_PATH" | grep -q '"/create-space"'; then
    pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'Test Space'); }"
    pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"
  fi
  pwcli close 2>/dev/null || true
  return 0
}

echo "[session-renewal] Running Setup: Register user (idempotent)..."
if scenario_setup; then
  echo "[session-renewal] Setup PASSED"
else
  echo "[session-renewal] Setup FAILED" >&2
  exit 1
fi

# ---------------------------------------------------------------------------
# Scenario A: Session persists after access token expiry (AC1)
# ---------------------------------------------------------------------------

scenario_a() {
  pwcli open "$E2E_BASE_URL/login" --browser=chromium
  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/login-page.yaml"

  pwcli run-code "async page => { await page.fill('input[name=\"email\"]', 'testuser@example.com'); }"
  pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"login-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

  # Assert not on /login after successful login
  pwcli_wait_for "window.location.pathname !== \"/login\"" 'true' 10 "navigated away from /login"
  PATHNAME=$(pwcli eval "window.location.pathname")
  if echo "$PATHNAME" | grep -qw '"/login"'; then
    echo "[session-renewal] FAIL: AC1 - still on /login after successful login" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-login.png"
    pwcli close 2>/dev/null || true
    return 1
  fi
  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/after-login.yaml"

  # Wait for access token to expire (configured short expiry: ~5s)
  sleep 6

  # Navigate to a protected page to trigger a fresh request cycle
  pwcli run-code "async page => { await page.goto('${E2E_BASE_URL}/specs'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

  # AC1: Still on protected page (silent refresh happened)
  pwcli_wait_for "window.location.pathname" '"/specs"' 10 "still on /specs after token refresh"
  PATHNAME_AFTER_RENEWAL=$(pwcli eval "window.location.pathname")
  if echo "$PATHNAME_AFTER_RENEWAL" | grep -qw '"/login"'; then
    echo "[session-renewal] FAIL: AC1 - redirected to /login after token expiry — silent refresh did not work" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-renewal.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # Absent: no error banners after renewal
  ABSENT_ERROR=$(pwcli eval "(document.querySelector('[role=alert], .error-banner, [data-testid*=error]')?.textContent ?? '').trim()")
  if [ -n "$ABSENT_ERROR" ] && ! echo "$ABSENT_ERROR" | grep -q '^""$'; then
    echo "[session-renewal] FAIL: ABSENT - error banner visible after silent renewal: $ABSENT_ERROR" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-absent-error.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # Absent: no loading spinners after page loaded
  ABSENT_SPINNER=$(pwcli eval "!!document.querySelector('[data-testid*=loading], [aria-label=Loading], [role=progressbar]')")
  if echo "$ABSENT_SPINNER" | grep -qw 'true'; then
    echo "[session-renewal] FAIL: ABSENT - loading spinner persists after page load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-absent-spinner.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # Absent: no orphan modals or dialogs
  ABSENT_MODAL=$(pwcli eval "!!document.querySelector('[role=dialog], dialog[open]')")
  if echo "$ABSENT_MODAL" | grep -qw 'true'; then
    echo "[session-renewal] FAIL: ABSENT - orphan modal visible after token renewal" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-absent-modal.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # Absent: no stale toast notifications about session expiry
  ABSENT_TOAST=$(pwcli eval "!!document.querySelector('[data-testid*=toast], [role=status]')")
  if echo "$ABSENT_TOAST" | grep -qw 'true'; then
    echo "[session-renewal] FAIL: ABSENT - stale toast visible during silent renewal" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-absent-toast.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # Absent: no browser console errors
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[session-renewal] FAIL: ABSENT - browser console errors after renewal: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-console-errors.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/after-renewal.yaml"
  pwcli close 2>/dev/null || true
  return 0
}

echo "[session-renewal] Running Scenario A: Session persists after token expiry..."
if scenario_a; then
  echo "[session-renewal] Scenario A PASSED"
else
  echo "[session-renewal] Scenario A FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario B: Redirect to /login when session cannot be renewed (AC2)
# ---------------------------------------------------------------------------

scenario_b() {
  # Open fresh session, log in
  pwcli open "$E2E_BASE_URL/login" --browser=chromium
  pwcli run-code "async page => { await page.fill('input[name=\"email\"]', 'testuser@example.com'); }"
  pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"login-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

  # Delete auth cookies to simulate fully expired session
  pwcli eval "document.cookie = 'specrun-auth-token=; max-age=0; path=/'"
  pwcli eval "document.cookie = 'specrun-refresh-token=; max-age=0; path=/'"
  pwcli run-code "async page => { await page.evaluate(() => { localStorage.clear(); }); }"

  # Reload to trigger fresh request cycle with no valid tokens
  pwcli run-code "async page => { await page.goto('${E2E_BASE_URL}/specs'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

  # AC2: Redirected to /login
  pwcli_wait_for "window.location.pathname" '"/login"' 10 "redirected to /login after session clear"
  PATHNAME_REDIRECT=$(pwcli eval "window.location.pathname")
  if ! echo "$PATHNAME_REDIRECT" | grep -qw '"/login"'; then
    echo "[session-renewal] FAIL: AC2 - expected redirect to /login but got $PATHNAME_REDIRECT" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac2.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # Absent: no orphan modals on /login after redirect
  ABSENT_MODAL=$(pwcli eval "!!document.querySelector('[role=dialog], dialog[open]')")
  if echo "$ABSENT_MODAL" | grep -qw 'true'; then
    echo "[session-renewal] FAIL: ABSENT - orphan modal on /login after session redirect" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-modal.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # Absent: no stale overlays
  ABSENT_OVERLAY=$(pwcli eval "!!document.querySelector('[data-testid*=toast], [data-testid=side-panel]')")
  if echo "$ABSENT_OVERLAY" | grep -qw 'true'; then
    echo "[session-renewal] FAIL: ABSENT - stale overlay on /login after session redirect" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-overlay.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/redirected-to-login.png"
  pwcli close 2>/dev/null || true
  return 0
}

echo "[session-renewal] Running Scenario B: Redirect when session cannot be renewed..."
if scenario_b; then
  echo "[session-renewal] Scenario B PASSED"
else
  echo "[session-renewal] Scenario B FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Teardown
# ---------------------------------------------------------------------------

echo "[session-renewal] Teardown..."
pwcli close 2>/dev/null || true

[ "$FAILED" -eq 0 ]
