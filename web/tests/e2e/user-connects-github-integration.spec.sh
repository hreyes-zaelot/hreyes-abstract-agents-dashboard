#!/usr/bin/env bash
# user-connects-github-integration.spec.sh — E2E scenario: A user navigates to Settings and initiates GitHub connection via OAuth
#
# Covers: web/src/app/(app)/settings/page.tsx, web/src/components/organisms/GitHubIntegration/GitHubIntegration.tsx, web/src/components/molecules/ConfirmDialog/ConfirmDialog.tsx, web/src/app/api/github/callback/route.ts, api/src/api/github_routes.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/github-integration"
mkdir -p "$SCENARIO_ARTIFACTS"

# Generate a unique email to avoid conflicts across runs
UNIQUE_EMAIL="github_test_$(date +%s)@example.com"

# Step 1: Open /create-user to register a fresh account (auto-logs in)
pwcli open "$E2E_BASE_URL/create-user" --browser=chromium

# Step 2: Fill registration form
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'GitHub Test User'); await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"

# Step 3: Submit registration and wait for auto-login redirect
pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Step 4: Assert registration succeeded — redirected to /create-space (first-time space setup)
CREATE_SPACE_PATH=$(pwcli eval "window.location.pathname")
if [[ "$CREATE_SPACE_PATH" != *"/create-space"* ]]; then
  echo "[user-connects-github-integration] FAIL: registration did not redirect to /create-space (path: $CREATE_SPACE_PATH)" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-registration.png"
  pwcli close
  exit 1
fi

# Step 4b: Create the required space to complete onboarding
pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'GitHub Test Space'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Step 5: Take post-registration screenshot
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/post-registration.png"

# Step 6: Click Settings in sidebar navigation
pwcli eval "document.querySelector('[data-testid=nav-button-settings], a[href=\"/settings\"]').click()"

# Step 6b: Click GitHub Integration tab in settings (default tab is Space Settings)
pwcli run-code "async page => { await page.waitForSelector('[data-testid=settings-nav-github]', { timeout: 10000 }); await page.click('[data-testid=settings-nav-github]'); }"

# Step 7: Wait for GitHub integration panel to load
pwcli run-code "async page => { await page.waitForSelector('[data-testid=github-integration]', { timeout: 10000 }); }"

# Step 8: Assert AC1 — Settings page is accessible and shows a Settings heading
SETTINGS_HEADING=$(pwcli eval "document.querySelector('h1').textContent")
if [[ "$SETTINGS_HEADING" != *"Settings"* ]]; then
  echo "[user-connects-github-integration] FAIL: AC1 - Settings heading not found (h1: $SETTINGS_HEADING)" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac1.png"
  pwcli close
  exit 1
fi

# Step 9: Wait for the Connect button to be rendered (GitHub status API must resolve first)
pwcli run-code "async page => { await page.waitForSelector('[data-testid=github-integration] button', { timeout: 10000 }); }"

# Step 9b: Assert AC2 — Connect GitHub button present inside github-integration panel
CONNECT_BTN=$(pwcli eval "!!document.querySelector('[data-testid=github-integration] button')")
if ! echo "$CONNECT_BTN" | grep -qw 'true'; then
  echo "[user-connects-github-integration] FAIL: AC2 - Connect GitHub button not present in [data-testid=github-integration]" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac2.png"
  pwcli close
  exit 1
fi

# Step 10: Take not-connected snapshot
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/not-connected.png"

# Step 11: Click Connect GitHub and wait for navigation toward GitHub OAuth
pwcli run-code "async page => { await Promise.all([page.waitForNavigation({ waitUntil: 'commit', timeout: 5000 }).catch(() => null), page.click('[data-testid=github-integration] button')]); }"

# Step 12: Assert AC3 — Browser navigated toward a GitHub OAuth authorization URL
CURRENT_URL=$(pwcli eval "window.location.href")
if [[ "$CURRENT_URL" != *"github.com"* ]]; then
  echo "[user-connects-github-integration] FAIL: AC3 - URL does not contain github.com after clicking Connect (url: $CURRENT_URL)" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac3.png"
  pwcli close
  exit 1
fi

# Step 13: Take final snapshot
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/oauth-redirect.png"

# Step 14: Close the browser
pwcli close

echo "[user-connects-github-integration] PASS: All acceptance criteria met"
