#!/usr/bin/env bash
# user-creates-spec-with-branch-selection.spec.sh — E2E scenario: user creates spec using From Branch mode
#
# Note: Full branch selection (From Branch mode with GitHub OAuth) requires GitHub integration
# which is not available in the E2E environment. This test verifies the observable UI behavior:
#   - Mode selector (SegmentedControl) is hidden when GitHub not connected
#   - Branch section is hidden when GitHub not connected
#   - From Scratch mode works correctly (the default)
#
# Covers: web/src/app/(app)/specs/page.tsx web/src/components/organisms/CreateSpecPanel/CreateSpecPanel.tsx web/src/components/molecules/Dropdown/Dropdown.tsx web/src/components/atoms/SegmentedControl/SegmentedControl.tsx web/src/hooks/queries/useBranches.ts api/src/api/github_routes.py api/src/api/spec_routes.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/branch-selection"
mkdir -p "$SCENARIO_ARTIFACTS"

# Step 1: Register a unique user (self-contained)
UNIQUE_EMAIL="branchselect_$(date +%s)@example.com"
pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'Branch Select User'); }"
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Step 2: Handle first-time user space creation (SpaceGuard redirects new users to /create-space)
AFTER_REG_PATH=$(pwcli eval "window.location.pathname")
if echo "$AFTER_REG_PATH" | grep -q '"/create-space"'; then
  pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'E2E Test Space'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"
fi

# Step 3: Assert redirect to /specs
REG_PATH=$(pwcli eval "window.location.pathname")
if ! echo "$REG_PATH" | grep -q '"/specs"'; then
  echo "[branch-selection] FAIL: expected redirect to /specs after registration, got $REG_PATH" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-registration.png"
  pwcli close
  exit 1
fi
echo "[branch-selection] PASS: redirected to /specs"

# Step 3: Open the Create panel
pwcli run-code "async page => { await page.click('[data-testid=\"specs-create-button\"]'); await page.waitForSelector('[data-testid=\"create-spec-panel\"]', { timeout: 5000 }); }"

# Step 4: Assert mode selector NOT visible when GitHub not connected
HAS_MODE_SELECTOR=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-mode-selector]')")
if ! echo "$HAS_MODE_SELECTOR" | grep -qw 'false'; then
  echo "[branch-selection] FAIL: create-spec-mode-selector should NOT be visible when GitHub not connected" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-mode-selector-visible.png"
  pwcli close
  exit 1
fi
echo "[branch-selection] PASS: Mode selector not visible without GitHub connection"

# Step 5: Assert branch section NOT visible when GitHub not connected
HAS_BRANCH_SECTION=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-branch-section]')")
if ! echo "$HAS_BRANCH_SECTION" | grep -qw 'false'; then
  echo "[branch-selection] FAIL: create-spec-branch-section should NOT be visible when GitHub not connected" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-branch-section-visible.png"
  pwcli close
  exit 1
fi
echo "[branch-selection] PASS: Branch section not visible without GitHub connection"

# Step 6: Assert From Scratch mode is the default — form has title/content inputs
HAS_TITLE=$(pwcli eval "!!document.querySelector('[data-testid=input-field-title]')")
if ! echo "$HAS_TITLE" | grep -qw 'true'; then
  echo "[branch-selection] FAIL: title input not found in default From Scratch mode" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-no-title.png"
  pwcli close
  exit 1
fi
echo "[branch-selection] PASS: Title input visible in default From Scratch mode"

# Step 7: Take screenshot
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-panel-no-github.png"

# Step 8: Close browser
pwcli close

echo "[branch-selection] All acceptance criteria verified."
