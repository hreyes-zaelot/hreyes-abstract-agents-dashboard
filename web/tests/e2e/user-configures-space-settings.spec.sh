#!/usr/bin/env bash
# user-configures-space-settings.spec.sh — E2E scenario: user configures space settings
#
# Covers: web/src/app/(app)/settings/page.tsx web/src/components/organisms/SpaceSettingsForm/SpaceSettingsForm.tsx web/src/components/organisms/GitHubIntegration/GitHubIntegration.tsx api/src/api/space_routes.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/space-settings"
mkdir -p "$SCENARIO_ARTIFACTS"
FAILED=0

# ---------------------------------------------------------------------------
# Setup: Register user, create space, navigate to /settings
# ---------------------------------------------------------------------------

UNIQUE_EMAIL="settings_$(date +%s)@example.com"

pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'Settings User'); }"
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# SpaceGuard redirects to /create-space
pwcli run-code "async page => { await page.waitForURL('**/create-space', { timeout: 10000 }); }"
pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'Settings Test Space'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Navigate to /settings
pwcli run-code "async page => { await page.goto('${E2E_BASE_URL}/settings'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"
pwcli_wait_for "window.location.pathname" '"/settings"' 10 "navigated to /settings"

SETUP_PATH=$(pwcli eval "window.location.pathname")
if ! echo "$SETUP_PATH" | grep -q '"/settings"'; then
  echo "[space-settings] SETUP FAIL: expected /settings, got $SETUP_PATH" >&2
  pwcli close
  exit 1
fi

# ---------------------------------------------------------------------------
# Scenario A-1: Settings page loads with Space Settings section (AC1, AC2, AC5)
# ---------------------------------------------------------------------------

scenario_a1() {
  # Absent elements: ConfirmDialog NOT visible on initial load
  ABSENT_CONFIRM=$(pwcli eval "!!document.querySelector('[data-testid=confirm-dialog]')")
  if echo "$ABSENT_CONFIRM" | grep -qw 'true'; then
    echo "[space-settings] FAIL: AC5 - ConfirmDialog visible on settings page load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-ac5.png"
    return 1
  fi

  # Absent: no orphan modals
  ABSENT_MODAL=$(pwcli eval "!!document.querySelector('[role=dialog], dialog[open]')")
  if echo "$ABSENT_MODAL" | grep -qw 'true'; then
    echo "[space-settings] FAIL: ABSENT - orphan modal on settings page" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-absent-modal.png"
    return 1
  fi

  # Absent: no stale toasts
  ABSENT_TOAST=$(pwcli eval "!!document.querySelector('[data-testid*=toast], [role=status]')")
  if echo "$ABSENT_TOAST" | grep -qw 'true'; then
    echo "[space-settings] FAIL: ABSENT - stale toast on settings page load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-absent-toast.png"
    return 1
  fi

  # Absent: no loading spinners
  ABSENT_SPINNER=$(pwcli eval "!!document.querySelector('[data-testid*=loading], [aria-label=Loading], [role=progressbar]')")
  if echo "$ABSENT_SPINNER" | grep -qw 'true'; then
    echo "[space-settings] FAIL: ABSENT - loading spinner on settings page" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-absent-spinner.png"
    return 1
  fi

  # Absent: no error banners
  ABSENT_ERROR=$(pwcli eval "!!document.querySelector('[role=alert], .error-banner, [data-testid*=error]')")
  if echo "$ABSENT_ERROR" | grep -qw 'true'; then
    echo "[space-settings] FAIL: ABSENT - error banner on settings page" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-absent-error.png"
    return 1
  fi

  # Absent: no browser console errors
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[space-settings] FAIL: ABSENT - browser console errors on settings page: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-console-errors.png"
    return 1
  fi

  # AC1: "Space Settings" section label visible
  SETTINGS_NAV_TEXT=$(pwcli eval "document.querySelector('[data-testid=\"settings-nav-space\"]')?.textContent")
  if ! echo "$SETTINGS_NAV_TEXT" | grep -q 'Space Settings'; then
    echo "[space-settings] FAIL: AC1 - 'Space Settings' section label not found, got $SETTINGS_NAV_TEXT" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-ac1.png"
    return 1
  fi

  # AC2: Space Name input visible
  SPACE_NAME_EXISTS=$(pwcli eval "!!document.querySelector('[data-testid=\"input-field-space-name\"]')")
  if ! echo "$SPACE_NAME_EXISTS" | grep -qw 'true'; then
    echo "[space-settings] FAIL: AC2 - space-name input not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-ac2-name.png"
    return 1
  fi

  # AC2: Solution directory input visible
  SOLUTION_DIR_EXISTS=$(pwcli eval "!!document.querySelector('[data-testid=\"input-field-solution-directory\"]')")
  if ! echo "$SOLUTION_DIR_EXISTS" | grep -qw 'true'; then
    echo "[space-settings] FAIL: AC2 - solution-directory input not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-ac2-dir.png"
    return 1
  fi
  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/settings-page.yaml"
  return 0
}

echo "[space-settings] Running Scenario A-1: Settings page loads..."
if scenario_a1; then
  echo "[space-settings] Scenario A-1 PASSED"
else
  echo "[space-settings] Scenario A-1 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario A-2: Update solution directory and save (AC3, AC6)
# ---------------------------------------------------------------------------

scenario_a2() {
  pwcli run-code "async page => {
    const input = page.locator('input[name=\"solution-directory\"]');
    await input.clear();
    await input.fill('/updated/project/path');
  }"

  pwcli run-code "async page => { await page.getByTestId('space-settings-save').click(); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

  # AC3: Success indicator appears — pwcli_wait_for is the assertion; no second eval
  # (the indicator auto-dismisses after 3s, so a redundant eval would race the timer)
  if ! pwcli_wait_for "document.querySelector('[data-testid=\"space-settings-form\"]')?.textContent?.includes('Settings saved') ?? false" 'true' 10 "settings saved indicator"; then
    echo "[space-settings] FAIL: AC3 - 'Settings saved' indicator not shown" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a2-ac3.png"
    return 1
  fi
  return 0
}

echo "[space-settings] Running Scenario A-2: Update solution directory..."
if scenario_a2; then
  echo "[space-settings] Scenario A-2 PASSED"
else
  echo "[space-settings] Scenario A-2 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario B-1: Validation prevents saving with empty Space Name (AC7)
# ---------------------------------------------------------------------------

scenario_b1() {
  # Clear space name
  pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', ''); }"

  # AC7: Save button disabled when Space Name is empty
  SAVE_DISABLED=$(pwcli eval "document.querySelector('[data-testid=\"space-settings-save\"]')?.disabled")
  if ! echo "$SAVE_DISABLED" | grep -qw 'true'; then
    echo "[space-settings] FAIL: AC7 - Save button should be disabled when Space Name is empty" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b1-ac7.png"
    return 1
  fi

  # Restore valid space name
  pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'Settings Test Space'); }"
  return 0
}

echo "[space-settings] Running Scenario B-1: Validation with empty Space Name..."
if scenario_b1; then
  echo "[space-settings] Scenario B-1 PASSED"
else
  echo "[space-settings] Scenario B-1 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario C-1: GitHub integration section is visible (AC4)
# ---------------------------------------------------------------------------

scenario_c1() {
  # GitHub Integration is rendered on the Space Settings page (no separate nav tab needed)
  pwcli_wait_for "!!document.querySelector('[data-testid=github-integration]')" 'true' 10 "github-integration panel visible"

  GITHUB_EXISTS=$(pwcli eval "!!document.querySelector('[data-testid=\"github-integration\"]')")
  if ! echo "$GITHUB_EXISTS" | grep -qw 'true'; then
    echo "[space-settings] FAIL: AC4 - GitHub integration section not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c1-ac4.png"
    return 1
  fi

  # Absent: no browser console errors at this checkpoint
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[space-settings] FAIL: ABSENT - browser console errors on GitHub section: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c1-console-errors.png"
    return 1
  fi

  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/outcome.png"
  return 0
}

echo "[space-settings] Running Scenario C-1: GitHub integration section..."
if scenario_c1; then
  echo "[space-settings] Scenario C-1 PASSED"
else
  echo "[space-settings] Scenario C-1 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Teardown
# ---------------------------------------------------------------------------

echo "[space-settings] Teardown..."
pwcli close 2>/dev/null || true

[ "$FAILED" -eq 0 ]
