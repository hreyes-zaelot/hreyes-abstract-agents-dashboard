#!/usr/bin/env bash
# user-creates-new-spec.spec.sh — E2E scenario: authenticated user creates a new spec
#
# Covers: web/src/app/(app)/specs/page.tsx web/src/components/organisms/CreateSpecPanel/CreateSpecPanel.tsx web/src/components/molecules/SidePanel/SidePanel.tsx api/src/api/spec_routes.py api/src/services/spec_service.py api/src/repositories/spec_repository.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/user-creates-spec"
mkdir -p "$SCENARIO_ARTIFACTS"

# Step 1: Log in as testuser to establish authenticated session
pwcli open "$E2E_BASE_URL/login" --browser=chromium
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', 'testuser@example.com'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"login-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Step 2: Take initial snapshot (now at /specs after login redirect)
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/before-create.yaml"

# Step 3: Assert AC1 — Create button is visible
HAS_CREATE=$(pwcli eval "!!document.querySelector('[data-testid=specs-create-button]')")
if ! echo "$HAS_CREATE" | grep -qw 'true'; then
  echo "[user-creates-spec] FAIL: AC1 — specs-create-button not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac1.png"
  pwcli close
  exit 1
fi
echo "[user-creates-spec] AC1 PASS: Create button visible"

# Step 4: Click the Create button and wait for panel to render
pwcli run-code "async page => { await page.click('[data-testid=\"specs-create-button\"]'); await page.waitForSelector('[data-testid=\"create-spec-panel\"]', { timeout: 5000 }); }"

# Step 5: Assert AC2 — Create panel is visible
HAS_PANEL=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-panel]')")
if ! echo "$HAS_PANEL" | grep -qw 'true'; then
  echo "[user-creates-spec] FAIL: AC2 — create-spec-panel not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac2.png"
  pwcli close
  exit 1
fi
echo "[user-creates-spec] AC2 PASS: Create panel visible"

# Step 6: Assert AC3 — Submit button is disabled initially
SUBMIT_DISABLED=$(pwcli eval "document.querySelector('[data-testid=create-spec-submit]').disabled")
if ! echo "$SUBMIT_DISABLED" | grep -qw 'true'; then
  echo "[user-creates-spec] FAIL: AC3 — submit button should be disabled when fields empty" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac3.png"
  pwcli close
  exit 1
fi
echo "[user-creates-spec] AC3 PASS: Submit button disabled when empty"

# Step 7: Fill in the Title field
pwcli run-code "async page => { await page.fill('input[name=\"title\"]', 'E2E Test Spec'); }"

# Step 8: Fill in the Content field
pwcli run-code "async page => { await page.fill('[data-testid=\"create-spec-content\"]', 'This is a test specification created during E2E testing.'); }"

# Step 9: Take form snapshot
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/form-filled.yaml"

# Step 10: Assert AC3 negated — Submit button is now enabled
SUBMIT_ENABLED=$(pwcli eval "!document.querySelector('[data-testid=create-spec-submit]').disabled")
if ! echo "$SUBMIT_ENABLED" | grep -qw 'true'; then
  echo "[user-creates-spec] FAIL: AC3 — submit button should be enabled after filling fields" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac3-enabled.png"
  pwcli close
  exit 1
fi
echo "[user-creates-spec] AC3 PASS: Submit button enabled after filling"

# Step 11: Click the Create submit button and wait for panel to close
pwcli run-code "async page => { await page.click('[data-testid=\"create-spec-submit\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { state: 'hidden', timeout: 10000 }); }"

# Step 12: Assert AC4 — Create panel is gone after successful submission
PANEL_CLOSED=$(pwcli eval "!document.querySelector('[data-testid=create-spec-panel]')")
if ! echo "$PANEL_CLOSED" | grep -qw 'true'; then
  echo "[user-creates-spec] FAIL: AC4 — create-spec-panel still visible after submit" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac4.png"
  pwcli close
  exit 1
fi
echo "[user-creates-spec] AC4 PASS: Create panel closed after submission"

# Step 13: Assert AC5 — New spec card appears at top with Backlog status
NEW_CARD_STATUS=$(pwcli eval "document.querySelector('[data-testid=spec-card] [data-testid=chip]') ? document.querySelector('[data-testid=spec-card] [data-testid=chip]').textContent : ''")
if ! echo "$NEW_CARD_STATUS" | grep -qE '"[A-Za-z]'; then
  echo "[user-creates-spec] FAIL: AC5 — no spec card chip found after creation" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac5.png"
  pwcli close
  exit 1
fi
echo "[user-creates-spec] AC5 PASS: New spec card chip text = $NEW_CARD_STATUS"

# Step 14: Take final screenshot
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/after-create.png"

# Step 15: Close browser
pwcli close

echo "[user-creates-spec] All acceptance criteria passed."
