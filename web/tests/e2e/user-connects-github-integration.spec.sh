#!/usr/bin/env bash
# user-connects-github-integration.spec.sh — E2E scenario: A user navigates to Settings and initiates GitHub connection via OAuth
#
# Covers: web/src/app/(app)/settings/page.tsx web/src/components/organisms/GitHubIntegration/GitHubIntegration.tsx web/src/components/molecules/ConfirmDialog/ConfirmDialog.tsx web/src/app/api/github/callback/route.ts api/src/api/github_routes.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/github-integration"
mkdir -p "$SCENARIO_ARTIFACTS"
FAILED=0

# ---------------------------------------------------------------------------
# Scenario A: Setup — Register user and navigate to Settings
# ---------------------------------------------------------------------------

scenario_a() {
  UNIQUE_EMAIL="github_test_$(date +%s)@example.com"
  pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
  pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'GitHub Test User'); await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

  CREATE_SPACE_PATH=$(pwcli eval "window.location.pathname")
  if ! echo "$CREATE_SPACE_PATH" | grep -q '"/create-space"'; then
    echo "[github-integration] FAIL: A - registration did not redirect to /create-space (path: $CREATE_SPACE_PATH)" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-registration.png"
    return 1
  fi

  pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'GitHub Test Space'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/post-registration.png"
  return 0
}

echo "[github-integration] Running Scenario A: Setup..."
if scenario_a; then
  echo "[github-integration] Scenario A PASSED"
else
  echo "[github-integration] Scenario A FAILED — cannot continue" >&2
  pwcli close 2>/dev/null || true
  exit 1
fi

# ---------------------------------------------------------------------------
# Scenario B: Settings page verification (AC1, AC2, AC4)
# ---------------------------------------------------------------------------

scenario_b() {
  # Navigate to settings via sidebar
  pwcli eval "document.querySelector('[data-testid=nav-button-settings], a[href=\"/settings\"]').click()"
  pwcli run-code "async page => { await page.waitForURL('**/settings', { timeout: 10000 }); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

  # Wait for GitHub integration panel (waits for GitHub status API to resolve)
  # Note: GitHub Integration is rendered on the Space Settings section (no separate tab)
  pwcli_wait_for "!!document.querySelector('[data-testid=github-integration]')" 'true' 10 "github-integration panel visible"

  # AC1: Settings heading present
  SETTINGS_HEADING=$(pwcli eval "document.querySelector('h1').textContent")
  if ! echo "$SETTINGS_HEADING" | grep -q "Settings"; then
    echo "[github-integration] FAIL: AC1 - Settings heading not found (h1: $SETTINGS_HEADING)" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac1.png"
    return 1
  fi

  # AC4: ConfirmDialog NOT visible in not-connected state
  ABSENT_CONFIRM=$(pwcli eval "!!document.querySelector('[data-testid=confirm-dialog]')")
  if echo "$ABSENT_CONFIRM" | grep -qw 'true'; then
    echo "[github-integration] FAIL: AC4 - ConfirmDialog visible on settings page in not-connected state" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac4.png"
    return 1
  fi

  # Absent: no orphan dialogs or modals
  ABSENT_MODAL=$(pwcli eval "!!document.querySelector('[role=dialog], dialog[open]')")
  if echo "$ABSENT_MODAL" | grep -qw 'true'; then
    echo "[github-integration] FAIL: ABSENT - orphan dialog visible on settings page" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-modal.png"
    return 1
  fi

  # Absent: no error banners
  ABSENT_ERROR=$(pwcli eval "!!document.querySelector('[role=alert], .error-banner, [data-testid*=error]')")
  if echo "$ABSENT_ERROR" | grep -qw 'true'; then
    echo "[github-integration] FAIL: ABSENT - error banner visible on settings page" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-error.png"
    return 1
  fi

  # Absent: no stale toasts
  ABSENT_TOAST=$(pwcli eval "!!document.querySelector('[data-testid*=toast], [role=status]')")
  if echo "$ABSENT_TOAST" | grep -qw 'true'; then
    echo "[github-integration] FAIL: ABSENT - stale toast on settings page" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-toast.png"
    return 1
  fi

  # Absent: no browser console errors
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[github-integration] FAIL: ABSENT - browser console errors on settings page: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-console-errors.png"
    return 1
  fi

  # Wait for Connect button to render (GitHub status must resolve before button appears)
  pwcli_wait_for "!!document.querySelector('[data-testid=github-integration] button')" 'true' 10 "Connect button rendered"

  # AC2: Connect button present
  CONNECT_BTN=$(pwcli eval "!!document.querySelector('[data-testid=github-integration] button')")
  if ! echo "$CONNECT_BTN" | grep -qw 'true'; then
    echo "[github-integration] FAIL: AC2 - Connect button not present in github-integration panel" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac2.png"
    return 1
  fi
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/not-connected.png"
  return 0
}

echo "[github-integration] Running Scenario B: Settings page verification..."
if scenario_b; then
  echo "[github-integration] Scenario B PASSED"
else
  echo "[github-integration] Scenario B FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario C: OAuth redirect initiation (AC3)
# ---------------------------------------------------------------------------

scenario_c() {
  pwcli run-code "async page => { await Promise.all([page.waitForNavigation({ waitUntil: 'commit', timeout: 5000 }).catch(() => null), page.click('[data-testid=github-integration] button')]); }"

  # AC3: URL contains github.com
  CURRENT_URL=$(pwcli eval "window.location.href")
  if ! echo "$CURRENT_URL" | grep -q "github.com"; then
    echo "[github-integration] FAIL: AC3 - URL does not contain github.com after clicking Connect (url: $CURRENT_URL)" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-ac3.png"
    return 1
  fi
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/oauth-redirect.png"
  return 0
}

echo "[github-integration] Running Scenario C: OAuth redirect initiation..."
if scenario_c; then
  echo "[github-integration] Scenario C PASSED"
else
  echo "[github-integration] Scenario C FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Teardown
# ---------------------------------------------------------------------------

echo "[github-integration] Teardown..."
pwcli close 2>/dev/null || true

[ "$FAILED" -eq 0 ]
