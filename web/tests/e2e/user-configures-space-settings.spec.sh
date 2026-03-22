#!/usr/bin/env bash
# user-configures-space-settings.spec.sh — E2E scenario: user configures space settings
#
# Covers: web/src/app/(app)/settings/page.tsx
#         web/src/components/organisms/SpaceSettingsForm/SpaceSettingsForm.tsx
#         web/src/components/organisms/GitHubIntegration/GitHubIntegration.tsx
#         api/src/api/space_routes.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/space-settings"
mkdir -p "$SCENARIO_ARTIFACTS"

# ---------------------------------------------------------------------------
# Setup: register a fresh user and create a space (prerequisite for settings)
# ---------------------------------------------------------------------------

UNIQUE_EMAIL="spacesettings_$(date +%s)@example.com"

pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'Settings User'); }"
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'SecurePass123'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# After registration, SpaceGuard redirects new user to /create-space
pwcli run-code "async page => { await page.waitForURL('**/create-space', { timeout: 10000 }); }"

# Create a space so the user can access the settings page
# InputField renders <input name="space-name"> — use name selector for fill
pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'Settings Test Space'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# User is now on /specs with an active space — navigate to settings
pwcli run-code "async page => { await page.goto('${E2E_BASE_URL}/settings'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# ---------------------------------------------------------------------------
# Scenario: user sees and updates space settings
# ---------------------------------------------------------------------------

pwcli snapshot --filename="$SCENARIO_ARTIFACTS/settings-page.yaml"

# AC1: Space Settings nav button is visible (data-testid="settings-nav-space")
SETTINGS_NAV_TEXT=$(pwcli eval "document.querySelector('[data-testid=\"settings-nav-space\"]')?.textContent")
if ! echo "$SETTINGS_NAV_TEXT" | grep -q 'Space Settings'; then
  echo "[space-settings] FAIL: expected 'Space Settings' section label, got $SETTINGS_NAV_TEXT" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-wrong-section-label.png"
  pwcli close
  exit 1
fi

# AC2: Space Name input is visible (InputField wrapper: data-testid="input-field-space-name")
SPACE_NAME_EXISTS=$(pwcli eval "!!document.querySelector('[data-testid=\"input-field-space-name\"]')")
if ! echo "$SPACE_NAME_EXISTS" | grep -qw 'true'; then
  echo "[space-settings] FAIL: space-name-input not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-no-space-name-input.png"
  pwcli close
  exit 1
fi

# AC2: Solution directory input is visible (InputField wrapper: data-testid="input-field-solution-directory")
SOLUTION_DIR_EXISTS=$(pwcli eval "!!document.querySelector('[data-testid=\"input-field-solution-directory\"]')")
if ! echo "$SOLUTION_DIR_EXISTS" | grep -qw 'true'; then
  echo "[space-settings] FAIL: solution-dir-input not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-no-solution-dir-input.png"
  pwcli close
  exit 1
fi

# Scenario A: Update solution directory and save
# InputField renders <input name="solution-directory"> — use name selector for fill
pwcli run-code "async page => {
  const input = page.locator('input[name=\"solution-directory\"]');
  await input.clear();
  await input.fill('/updated/project/path');
}"

pwcli run-code "async page => { await page.getByTestId('space-settings-save').click(); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# AC3: Success indicator appears
SETTINGS_SAVED=$(pwcli eval "document.querySelector('[data-testid=\"space-settings-form\"]')?.textContent?.includes('Settings saved')")
if ! echo "$SETTINGS_SAVED" | grep -qw 'true'; then
  echo "[space-settings] FAIL: 'Settings saved' indicator not shown" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-no-success-indicator.png"
  pwcli close
  exit 1
fi

# AC4: GitHub integration is visible — click GitHub nav to switch section
pwcli run-code "async page => { await page.getByTestId('settings-nav-github').click(); }"
GITHUB_EXISTS=$(pwcli eval "!!document.querySelector('[data-testid=\"github-integration\"]')")
if ! echo "$GITHUB_EXISTS" | grep -qw 'true'; then
  echo "[space-settings] FAIL: GitHub integration section not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-no-github-integration.png"
  pwcli close
  exit 1
fi

pwcli screenshot --filename="$SCENARIO_ARTIFACTS/outcome.png"
pwcli close
echo "[space-settings] PASS: all acceptance criteria verified"
