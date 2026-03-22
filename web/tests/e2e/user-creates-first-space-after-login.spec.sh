#!/usr/bin/env bash
# user-creates-first-space-after-login.spec.sh — E2E scenario: new user creates first space
#
# Covers: web/src/app/(app)/layout.tsx web/src/app/(app)/create-space/page.tsx
#         web/src/components/organisms/SpaceSelector/SpaceSelector.tsx api/src/api/space_routes.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/first-space"
mkdir -p "$SCENARIO_ARTIFACTS"

# ---------------------------------------------------------------------------
# Setup: register a fresh user (no spaces after registration)
# A unique email avoids conflicts across test runs.
# ---------------------------------------------------------------------------

UNIQUE_EMAIL="firstspace_$(date +%s)@example.com"

pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'First Space User'); }"
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'SecurePass123'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# After registration the app auto-logs in and navigates to /specs.
# SpaceGuard detects 0 spaces and redirects to /create-space.
pwcli run-code "async page => { await page.waitForURL('**/create-space', { timeout: 10000 }); }"

# ---------------------------------------------------------------------------
# Scenario A (happy path): New user is redirected to /create-space
# ---------------------------------------------------------------------------

# AC1: New user with no spaces is redirected to /create-space
CURRENT_PATH=$(pwcli eval "window.location.pathname")
if ! echo "$CURRENT_PATH" | grep -q '"/create-space"'; then
  echo "[first-space] FAIL: expected redirect to /create-space, got $CURRENT_PATH" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-no-redirect.png"
  pwcli close
  exit 1
fi
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/create-page.yaml"

# AC2: Space Name input wrapper is visible (InputField renders data-testid="input-field-{name}")
SPACE_NAME_EXISTS=$(pwcli eval "!!document.querySelector('[data-testid=\"input-field-space-name\"]')")
if ! echo "$SPACE_NAME_EXISTS" | grep -qw 'true'; then
  echo "[first-space] FAIL: Space Name input not found on create-space page" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-no-space-name-input.png"
  pwcli close
  exit 1
fi

# Fill the Space Name (InputField renders <input name="space-name">) and submit
pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'My First Project'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# AC3: User lands on /specs after creation
SPECS_PATH=$(pwcli eval "window.location.pathname")
if ! echo "$SPECS_PATH" | grep -q '"/specs"'; then
  echo "[first-space] FAIL: expected /specs after create, got $SPECS_PATH" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-no-redirect-to-specs.png"
  pwcli close
  exit 1
fi

# AC4: Space name appears in sidebar space selector
SPACE_SELECTOR_TEXT=$(pwcli eval "document.querySelector('[data-testid=\"space-selector-trigger\"]')?.textContent")
if ! echo "$SPACE_SELECTOR_TEXT" | grep -q 'My First Project'; then
  echo "[first-space] FAIL: expected 'My First Project' in space selector, got $SPACE_SELECTOR_TEXT" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-space-not-in-selector.png"
  pwcli close
  exit 1
fi

pwcli screenshot --filename="$SCENARIO_ARTIFACTS/outcome.png"

# ---------------------------------------------------------------------------
# Scenario B (blocked path): Direct access to /specs without space redirects
# ---------------------------------------------------------------------------
# (Covered by Scenario A above — opening /specs as a new user with 0 spaces
# causes SpaceGuard to redirect to /create-space)

pwcli close
echo "[first-space] PASS: all acceptance criteria verified"
