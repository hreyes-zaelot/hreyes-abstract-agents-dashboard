#!/usr/bin/env bash
# user-navigates-via-sidebar.spec.sh — E2E scenario: Authenticated user navigates between screens via the sidebar and observes active state
#
# Covers: web/src/components/organisms/Sidebar/Sidebar.tsx web/src/components/molecules/NavButton/NavButton.tsx web/src/components/molecules/UserAvatarMenu/UserAvatarMenu.tsx web/src/app/(app)/layout.tsx
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/user-navigates-sidebar"
mkdir -p "$SCENARIO_ARTIFACTS"
FAILED=0

# ---------------------------------------------------------------------------
# Setup: Register user, create space, navigate to /summary
# ---------------------------------------------------------------------------

UNIQUE_EMAIL="sidebar_$(date +%s)@example.com"

pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'Sidebar User'); }"
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# SpaceGuard redirects to /create-space
pwcli_wait_for "window.location.pathname" '"/create-space"' 10 "redirected to /create-space after registration"
pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'Nav Test Space'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Navigate to /summary for sidebar tests
pwcli run-code "async page => { await page.goto('${E2E_BASE_URL}/summary'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"
pwcli_wait_for "window.location.pathname" '"/summary"' 10 "navigated to /summary"

SETUP_PATH=$(pwcli eval "window.location.pathname")
if ! echo "$SETUP_PATH" | grep -q '"/summary"'; then
  echo "[user-navigates-sidebar] SETUP FAIL: expected /summary after setup, got $SETUP_PATH" >&2
  pwcli close
  exit 1
fi

# ---------------------------------------------------------------------------
# Scenario A-1: Sidebar and nav buttons visible on initial load (AC1, AC2)
# ---------------------------------------------------------------------------

scenario_a1() {
  # Absent elements: no SpaceSelector dropdown expanded, no UserAvatarMenu popup
  ABSENT_MENU=$(pwcli eval "!!document.querySelector('[data-testid=avatar-menu]')")
  if echo "$ABSENT_MENU" | grep -qw 'true'; then
    echo "[user-navigates-sidebar] FAIL: ABSENT - avatar menu visible on initial load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-absent-menu.png"
    return 1
  fi

  # Absent: no stale toasts
  ABSENT_TOAST=$(pwcli eval "!!document.querySelector('[data-testid*=toast], [role=status]')")
  if echo "$ABSENT_TOAST" | grep -qw 'true'; then
    echo "[user-navigates-sidebar] FAIL: ABSENT - stale toast visible on initial load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-absent-toast.png"
    return 1
  fi

  # Absent: no loading spinners
  ABSENT_SPINNER=$(pwcli eval "!!document.querySelector('[data-testid*=loading], [aria-label=Loading], [role=progressbar]')")
  if echo "$ABSENT_SPINNER" | grep -qw 'true'; then
    echo "[user-navigates-sidebar] FAIL: ABSENT - loading spinner visible after page load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-absent-spinner.png"
    return 1
  fi

  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/initial-summary.yaml"

  # AC1: Sidebar visible with all 5 nav buttons
  SIDEBAR_CHECK=$(pwcli eval "!!document.querySelector('[data-testid=sidebar]') && !!document.querySelector('[data-testid=nav-button-summary]') && !!document.querySelector('[data-testid=nav-button-specs]') && !!document.querySelector('[data-testid=nav-button-runs]') && !!document.querySelector('[data-testid=nav-button-board]') && !!document.querySelector('[data-testid=nav-button-space]')")
  if ! echo "$SIDEBAR_CHECK" | grep -qw 'true'; then
    echo "[user-navigates-sidebar] FAIL: AC1 - Sidebar or nav buttons missing" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-ac1.png"
    return 1
  fi

  # AC2: Summary button active
  SUMMARY_ACTIVE=$(pwcli eval "document.querySelector('[data-testid=nav-button-summary]').getAttribute('data-active')")
  if ! echo "$SUMMARY_ACTIVE" | grep -qw '"true"'; then
    echo "[user-navigates-sidebar] FAIL: AC2 - Summary button is not active on /summary" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-ac2.png"
    return 1
  fi

  # Other buttons should NOT be active
  SPECS_ACTIVE=$(pwcli eval "document.querySelector('[data-testid=nav-button-specs]').getAttribute('data-active')")
  if echo "$SPECS_ACTIVE" | grep -qw '"true"'; then
    echo "[user-navigates-sidebar] FAIL: AC2 - Specs button should not be active on /summary" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-specs-active.png"
    return 1
  fi
  return 0
}

echo "[user-navigates-sidebar] Running Scenario A-1: Sidebar visible on initial load..."
if scenario_a1; then
  echo "[user-navigates-sidebar] Scenario A-1 PASSED"
else
  echo "[user-navigates-sidebar] Scenario A-1 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario A-2: Navigate to Specs and verify active state transfer (AC3)
# ---------------------------------------------------------------------------

scenario_a2() {
  pwcli eval "document.querySelector('[data-testid=nav-button-specs]').click()"
  pwcli_wait_for "window.location.pathname" '"/specs"' 10 "URL changed to /specs"

  PATHNAME=$(pwcli eval "window.location.pathname")
  if ! echo "$PATHNAME" | grep -q '"/specs"'; then
    echo "[user-navigates-sidebar] FAIL: AC3 - URL did not change to /specs (got: $PATHNAME)" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a2-url.png"
    return 1
  fi

  # Absent: no orphan overlays after navigation
  ABSENT_OVERLAY=$(pwcli eval "!!document.querySelector('[role=dialog], [data-testid*=modal], dialog[open]')")
  if echo "$ABSENT_OVERLAY" | grep -qw 'true'; then
    echo "[user-navigates-sidebar] FAIL: ABSENT - orphan overlay after navigation to /specs" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a2-absent-overlay.png"
    return 1
  fi

  # Absent: no loading spinners after navigation
  ABSENT_SPINNER=$(pwcli eval "!!document.querySelector('[data-testid*=loading], [aria-label=Loading], [role=progressbar]')")
  if echo "$ABSENT_SPINNER" | grep -qw 'true'; then
    echo "[user-navigates-sidebar] FAIL: ABSENT - loading spinner after navigation to /specs" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a2-absent-spinner.png"
    return 1
  fi

  # Absent: no error banners
  ABSENT_ERROR=$(pwcli eval "!!document.querySelector('[role=alert], .error-banner, [data-testid*=error]')")
  if echo "$ABSENT_ERROR" | grep -qw 'true'; then
    echo "[user-navigates-sidebar] FAIL: ABSENT - error banner after navigation to /specs" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a2-absent-error.png"
    return 1
  fi

  # Absent: no browser console errors
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[user-navigates-sidebar] FAIL: ABSENT - browser console errors after navigation: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a2-console-errors.png"
    return 1
  fi

  SPECS_ACTIVE=$(pwcli eval "document.querySelector('[data-testid=nav-button-specs]').getAttribute('data-active')")
  if ! echo "$SPECS_ACTIVE" | grep -qw '"true"'; then
    echo "[user-navigates-sidebar] FAIL: AC3 - Specs button not active after navigation" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a2-active.png"
    return 1
  fi

  SUMMARY_ACTIVE=$(pwcli eval "document.querySelector('[data-testid=nav-button-summary]').getAttribute('data-active')")
  if echo "$SUMMARY_ACTIVE" | grep -qw '"true"'; then
    echo "[user-navigates-sidebar] FAIL: AC3 - Summary button still active after navigating to /specs" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a2-summary-still-active.png"
    return 1
  fi

  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/after-specs-nav.yaml"
  return 0
}

echo "[user-navigates-sidebar] Running Scenario A-2: Navigate to Specs..."
if scenario_a2; then
  echo "[user-navigates-sidebar] Scenario A-2 PASSED"
else
  echo "[user-navigates-sidebar] Scenario A-2 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario A-3: Navigate to Runs and verify active state transfer (AC3)
# ---------------------------------------------------------------------------

scenario_a3() {
  pwcli eval "document.querySelector('[data-testid=nav-button-runs]').click()"
  pwcli_wait_for "window.location.pathname" '"/runs"' 10 "URL changed to /runs"

  PATHNAME=$(pwcli eval "window.location.pathname")
  if ! echo "$PATHNAME" | grep -q '"/runs"'; then
    echo "[user-navigates-sidebar] FAIL: AC3 - URL did not change to /runs (got: $PATHNAME)" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a3-url.png"
    return 1
  fi

  RUNS_ACTIVE=$(pwcli eval "document.querySelector('[data-testid=nav-button-runs]').getAttribute('data-active')")
  if ! echo "$RUNS_ACTIVE" | grep -qw '"true"'; then
    echo "[user-navigates-sidebar] FAIL: AC3 - Runs button not active after navigation" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a3-active.png"
    return 1
  fi

  SPECS_ACTIVE=$(pwcli eval "document.querySelector('[data-testid=nav-button-specs]').getAttribute('data-active')")
  if echo "$SPECS_ACTIVE" | grep -qw '"true"'; then
    echo "[user-navigates-sidebar] FAIL: AC3 - Specs button still active after navigating to /runs" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a3-specs-still-active.png"
    return 1
  fi
  return 0
}

echo "[user-navigates-sidebar] Running Scenario A-3: Navigate to Runs..."
if scenario_a3; then
  echo "[user-navigates-sidebar] Scenario A-3 PASSED"
else
  echo "[user-navigates-sidebar] Scenario A-3 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario B-1: Avatar visible with initials (AC4)
# ---------------------------------------------------------------------------

scenario_b1() {
  AVATAR_TEXT=$(pwcli eval "document.querySelector('[data-testid=user-avatar]')?.textContent")
  if echo "$AVATAR_TEXT" | grep -qw 'null\|undefined\|""'; then
    echo "[user-navigates-sidebar] FAIL: AC4 - User avatar not visible or has no initials" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b1-ac4.png"
    return 1
  fi
  return 0
}

echo "[user-navigates-sidebar] Running Scenario B-1: Avatar visible with initials..."
if scenario_b1; then
  echo "[user-navigates-sidebar] Scenario B-1 PASSED"
else
  echo "[user-navigates-sidebar] Scenario B-1 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario B-2: Open avatar menu and verify options (AC5)
# ---------------------------------------------------------------------------

scenario_b2() {
  pwcli eval "document.querySelector('[data-testid=user-avatar]').click()"
  pwcli_wait_for "!!document.querySelector('[data-testid=avatar-menu]')" 'true' 5 "avatar menu visible"

  MENU_CHECK=$(pwcli eval "!!document.querySelector('[data-testid=avatar-menu]') && document.querySelector('[data-testid=avatar-menu]').textContent.includes('Profile') && document.querySelector('[data-testid=avatar-menu]').textContent.includes('Logout')")
  if ! echo "$MENU_CHECK" | grep -qw 'true'; then
    echo "[user-navigates-sidebar] FAIL: AC5 - Avatar menu missing or does not contain Profile/Logout" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b2-ac5.png"
    return 1
  fi
  return 0
}

echo "[user-navigates-sidebar] Running Scenario B-2: Open avatar menu..."
if scenario_b2; then
  echo "[user-navigates-sidebar] Scenario B-2 PASSED"
else
  echo "[user-navigates-sidebar] Scenario B-2 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario B-3: Dismiss avatar menu by clicking outside (AC6)
# ---------------------------------------------------------------------------

scenario_b3() {
  # Click outside to trigger mousedown dismissal
  pwcli run-code "async page => { await page.mouse.click(1, 1); }"

  MENU_CLOSED=$(pwcli eval "!document.querySelector('[data-testid=avatar-menu]')")
  if ! echo "$MENU_CLOSED" | grep -qw 'true'; then
    echo "[user-navigates-sidebar] FAIL: AC6 - Avatar menu did not close after clicking outside" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b3-ac6.png"
    return 1
  fi
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/final-state.png"
  return 0
}

echo "[user-navigates-sidebar] Running Scenario B-3: Dismiss avatar menu..."
if scenario_b3; then
  echo "[user-navigates-sidebar] Scenario B-3 PASSED"
else
  echo "[user-navigates-sidebar] Scenario B-3 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Teardown
# ---------------------------------------------------------------------------

echo "[user-navigates-sidebar] Teardown..."
pwcli close 2>/dev/null || true

[ "$FAILED" -eq 0 ]
