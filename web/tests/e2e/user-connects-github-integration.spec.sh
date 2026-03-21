#!/usr/bin/env bash
# user-connects-github-integration.spec.sh — E2E scenario: A user navigates to Settings and initiates GitHub connection via OAuth
#
# Covers: web/src/app/(app)/settings/page.tsx, web/src/components/organisms/GitHubIntegration/GitHubIntegration.tsx, web/src/components/molecules/ConfirmDialog/ConfirmDialog.tsx, web/src/app/api/github/callback/route.ts, api/src/api/github_routes.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/github-integration"
mkdir -p "$SCENARIO_ARTIFACTS"

# Step 1: Open /login
pwcli open "$E2E_BASE_URL/login" --browser=chromium

# Step 2: Fill login form
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', 'testuser@example.com'); await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"

# Step 3: Submit login and wait for redirect
pwcli run-code "async page => { await page.click('[data-testid=\"login-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Step 4: Assert login succeeded — redirected to /specs
LOGIN_PATH=$(pwcli eval "window.location.pathname")
if [[ "$LOGIN_PATH" != *"/specs"* ]]; then
  echo "[user-connects-github-integration] FAIL: login did not redirect to /specs (path: $LOGIN_PATH)" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-login.png"
  pwcli close
  exit 1
fi

# Step 5: Take post-login screenshot
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/post-login.png"

# Step 6: Click Settings in sidebar navigation
pwcli eval "document.querySelector('[data-testid=nav-button-settings], a[href=\"/settings\"]').click()"

# Step 7: Wait for Settings page to load
pwcli run-code "async page => { await page.waitForLoadState('networkidle', { timeout: 5000 }); }"

# Step 8: Assert AC1 — Settings page is accessible and shows a Settings heading
SETTINGS_HEADING=$(pwcli eval "document.querySelector('h1').textContent")
if [[ "$SETTINGS_HEADING" != *"Settings"* ]]; then
  echo "[user-connects-github-integration] FAIL: AC1 - Settings heading not found (h1: $SETTINGS_HEADING)" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac1.png"
  pwcli close
  exit 1
fi

# Step 9: Assert AC2 — Connect GitHub button present inside github-integration panel
CONNECT_BTN=$(pwcli eval "!!document.querySelector('[data-testid=github-integration] button')")
if [ "$CONNECT_BTN" != "true" ]; then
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
