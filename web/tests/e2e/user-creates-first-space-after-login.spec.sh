#!/usr/bin/env bash
# user-creates-first-space-after-login.spec.sh — E2E scenario: new user creates first space
#
# Covers: web/src/app/(app)/layout.tsx web/src/app/(app)/create-space/page.tsx web/src/components/organisms/SpaceSelector/SpaceSelector.tsx api/src/api/space_routes.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/first-space"
mkdir -p "$SCENARIO_ARTIFACTS"
FAILED=0

# ---------------------------------------------------------------------------
# Setup: Register a fresh user (no spaces after registration)
# ---------------------------------------------------------------------------

UNIQUE_EMAIL="firstspace_$(date +%s)@example.com"

pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'First Space User'); }"
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# SpaceGuard should redirect to /create-space
pwcli_wait_for "window.location.pathname" '"/create-space"' 10 "redirected to /create-space"

SETUP_PATH=$(pwcli eval "window.location.pathname")
if ! echo "$SETUP_PATH" | grep -q '"/create-space"'; then
  echo "[first-space] SETUP FAIL: expected redirect to /create-space, got $SETUP_PATH" >&2
  pwcli close
  exit 1
fi

# ---------------------------------------------------------------------------
# Scenario A-1: SpaceGuard redirects new user to /create-space (AC1)
# ---------------------------------------------------------------------------

scenario_a1() {
  # Absent elements: no modals or stale toasts
  ABSENT_MODAL=$(pwcli eval "!!document.querySelector('[role=dialog], dialog[open]')")
  if echo "$ABSENT_MODAL" | grep -qw 'true'; then
    echo "[first-space] FAIL: ABSENT - orphan modal on /create-space" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-absent-modal.png"
    return 1
  fi

  ABSENT_TOAST=$(pwcli eval "!!document.querySelector('[data-testid*=toast], [role=status]')")
  if echo "$ABSENT_TOAST" | grep -qw 'true'; then
    echo "[first-space] FAIL: ABSENT - stale toast on /create-space" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-absent-toast.png"
    return 1
  fi

  # Absent: no loading spinners after SpaceGuard redirect
  ABSENT_SPINNER=$(pwcli eval "!!document.querySelector('[data-testid*=loading], [aria-label=Loading], [role=progressbar]')")
  if echo "$ABSENT_SPINNER" | grep -qw 'true'; then
    echo "[first-space] FAIL: ABSENT - loading spinner visible after SpaceGuard redirect" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-absent-spinner.png"
    return 1
  fi

  # Absent: no error banners
  ABSENT_ERROR=$(pwcli eval "!!document.querySelector('[role=alert], .error-banner, [data-testid*=error]')")
  if echo "$ABSENT_ERROR" | grep -qw 'true'; then
    echo "[first-space] FAIL: ABSENT - error banner visible on /create-space" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-absent-error.png"
    return 1
  fi

  # Absent: no browser console errors (especially after SpaceGuard redirect depending on store hydration)
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[first-space] FAIL: ABSENT - browser console errors on /create-space: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-console-errors.png"
    return 1
  fi

  CURRENT_PATH=$(pwcli eval "window.location.pathname")
  if ! echo "$CURRENT_PATH" | grep -q '"/create-space"'; then
    echo "[first-space] FAIL: AC1 - expected /create-space, got $CURRENT_PATH" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-ac1.png"
    return 1
  fi
  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/create-page.yaml"
  return 0
}

echo "[first-space] Running Scenario A-1: SpaceGuard redirects to /create-space..."
if scenario_a1; then
  echo "[first-space] Scenario A-1 PASSED"
else
  echo "[first-space] Scenario A-1 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario A-2: Create Space form with disabled/enabled button (AC2, AC5, AC6)
# ---------------------------------------------------------------------------

scenario_a2() {
  # AC2: Space Name input visible
  SPACE_NAME_EXISTS=$(pwcli eval "!!document.querySelector('[data-testid=\"input-field-space-name\"]')")
  if ! echo "$SPACE_NAME_EXISTS" | grep -qw 'true'; then
    echo "[first-space] FAIL: AC2 - Space Name input not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a2-ac2.png"
    return 1
  fi

  # AC5: Create Space submit button disabled when Space Name is empty
  SUBMIT_DISABLED=$(pwcli eval "document.querySelector('[data-testid=\"create-space-submit\"]')?.disabled")
  if ! echo "$SUBMIT_DISABLED" | grep -qw 'true'; then
    echo "[first-space] FAIL: AC5 - submit button should be disabled when Space Name is empty" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a2-ac5.png"
    return 1
  fi

  # Fill space name
  pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'My First Project'); }"

  # AC6: Submit button enabled after filling Space Name
  SUBMIT_ENABLED=$(pwcli eval "document.querySelector('[data-testid=\"create-space-submit\"]')?.disabled")
  if echo "$SUBMIT_ENABLED" | grep -qw 'true'; then
    echo "[first-space] FAIL: AC6 - submit button should be enabled after filling Space Name" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a2-ac6.png"
    return 1
  fi
  return 0
}

echo "[first-space] Running Scenario A-2: Create Space form validation..."
if scenario_a2; then
  echo "[first-space] Scenario A-2 PASSED"
else
  echo "[first-space] Scenario A-2 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario A-3: Submit form creates space and redirects to /specs (AC3, AC4)
# ---------------------------------------------------------------------------

scenario_a3() {
  pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"
  pwcli_wait_for "window.location.pathname" '"/specs"' 10 "redirect to /specs after space creation"

  # AC3: Redirected to /specs
  SPECS_PATH=$(pwcli eval "window.location.pathname")
  if ! echo "$SPECS_PATH" | grep -q '"/specs"'; then
    echo "[first-space] FAIL: AC3 - expected /specs after space creation, got $SPECS_PATH" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a3-ac3.png"
    return 1
  fi

  # Absent elements after redirect: no loading spinners, no stale toasts, no error banners
  ABSENT_SPINNER=$(pwcli eval "!!document.querySelector('[data-testid*=loading], [aria-label=Loading], [role=progressbar]')")
  if echo "$ABSENT_SPINNER" | grep -qw 'true'; then
    echo "[first-space] FAIL: ABSENT - loading spinner visible after redirect to /specs" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a3-absent-spinner.png"
    return 1
  fi

  ABSENT_TOAST=$(pwcli eval "!!document.querySelector('[data-testid*=toast], [role=status]')")
  if echo "$ABSENT_TOAST" | grep -qw 'true'; then
    echo "[first-space] FAIL: ABSENT - stale toast visible after space creation" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a3-absent-toast.png"
    return 1
  fi

  ABSENT_ERROR=$(pwcli eval "!!document.querySelector('[role=alert], .error-banner, [data-testid*=error]')")
  if echo "$ABSENT_ERROR" | grep -qw 'true'; then
    echo "[first-space] FAIL: ABSENT - error banner visible after redirect to /specs" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a3-absent-error.png"
    return 1
  fi

  # Absent: no browser console errors
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[first-space] FAIL: ABSENT - browser console errors after space creation: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a3-console-errors.png"
    return 1
  fi

  # AC4: Space name appears in sidebar space selector
  SPACE_SELECTOR_TEXT=$(pwcli eval "document.querySelector('[data-testid=\"space-selector-trigger\"]')?.textContent")
  if ! echo "$SPACE_SELECTOR_TEXT" | grep -q 'My First Project'; then
    echo "[first-space] FAIL: AC4 - expected 'My First Project' in space selector, got $SPACE_SELECTOR_TEXT" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a3-ac4.png"
    return 1
  fi
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/outcome.png"
  return 0
}

echo "[first-space] Running Scenario A-3: Submit creates space and redirects..."
if scenario_a3; then
  echo "[first-space] Scenario A-3 PASSED"
else
  echo "[first-space] Scenario A-3 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Teardown
# ---------------------------------------------------------------------------

echo "[first-space] Teardown..."
pwcli close 2>/dev/null || true

[ "$FAILED" -eq 0 ]
