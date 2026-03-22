#!/usr/bin/env bash
# user-creates-new-spec.spec.sh — E2E scenario: authenticated user creates a new spec
#
# Covers: web/src/app/(app)/specs/page.tsx web/src/components/organisms/CreateSpecPanel/CreateSpecPanel.tsx web/src/components/molecules/SidePanel/SidePanel.tsx web/src/components/molecules/MarkdownEditor/MarkdownEditor.tsx api/src/api/spec_routes.py api/src/services/spec_service.py api/src/repositories/spec_repository.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/user-creates-spec"
mkdir -p "$SCENARIO_ARTIFACTS"

# Step 1: Register a unique user (self-contained — no dependency on seeded users)
UNIQUE_EMAIL="createspec_$(date +%s)@example.com"
pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'Create Spec User'); }"
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Step 2: Handle first-time user space creation (SpaceGuard redirects new users to /create-space)
AFTER_REG_PATH=$(pwcli eval "window.location.pathname")
if echo "$AFTER_REG_PATH" | grep -q '"/create-space"'; then
  pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'E2E Test Space'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"
fi

# Step 3: Take initial snapshot (now at /specs after login redirect)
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

# Step 5: Assert AC2 — Create panel is visible with Space Context, Title, and MarkdownEditor
HAS_PANEL=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-panel]')")
if ! echo "$HAS_PANEL" | grep -qw 'true'; then
  echo "[user-creates-spec] FAIL: AC2 — create-spec-panel not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac2.png"
  pwcli close
  exit 1
fi
echo "[user-creates-spec] AC2 PASS: Create panel visible"

# Step 6: Assert AC3 — Space Context row is visible with a space name
HAS_SPACE_ROW=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-space-name]')")
if ! echo "$HAS_SPACE_ROW" | grep -qw 'true'; then
  echo "[user-creates-spec] FAIL: AC3 — create-spec-space-name not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac3-space.png"
  pwcli close
  exit 1
fi
SPACE_TEXT=$(pwcli eval "document.querySelector('[data-testid=create-spec-space-name]').textContent")
if ! echo "$SPACE_TEXT" | grep -qE '[A-Za-z]'; then
  echo "[user-creates-spec] FAIL: AC3 — space name is empty" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac3-space-text.png"
  pwcli close
  exit 1
fi
echo "[user-creates-spec] AC3 PASS: Space Context row visible with value: $SPACE_TEXT"

# Step 7: Assert AC10 — Branch section NOT visible (no GitHub connected in E2E)
HAS_BRANCH_SECTION=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-branch-section]')")
if ! echo "$HAS_BRANCH_SECTION" | grep -qw 'false'; then
  echo "[user-creates-spec] FAIL: AC10 — create-spec-branch-section should not be visible when GitHub not connected" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac10.png"
  pwcli close
  exit 1
fi
echo "[user-creates-spec] AC10 PASS: Branch section not visible when GitHub not connected"

# Step 8: Assert AC4 — Submit button is disabled initially (fields empty)
SUBMIT_DISABLED=$(pwcli eval "document.querySelector('[data-testid=create-spec-submit]').disabled")
if ! echo "$SUBMIT_DISABLED" | grep -qw 'true'; then
  echo "[user-creates-spec] FAIL: AC4 — submit button should be disabled when fields empty" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac4-disabled.png"
  pwcli close
  exit 1
fi
echo "[user-creates-spec] AC4 PASS: Submit button disabled when fields empty"

# Step 8: Fill in the Title field
pwcli run-code "async page => { await page.fill('input[name=\"title\"]', 'E2E Test Spec'); }"

# Step 9: Fill in the MarkdownEditor content area
pwcli run-code "async page => { await page.click('[data-testid=\"markdown-editor-content\"]'); }"
pwcli run-code "async page => { await page.keyboard.type('This is a test specification created during E2E testing.'); }"

# Step 10: Assert AC7 — Click 'Add Figma file' button and wait for entry row
pwcli run-code "async page => { await page.click('[data-testid=\"create-spec-add-figma\"]'); await page.waitForSelector('[data-testid=\"input-field-figma-name\"]', { timeout: 3000 }); }"
HAS_FIGMA_ENTRY=$(pwcli eval "!!document.querySelector('[data-testid=\"input-field-figma-name\"]')")
if ! echo "$HAS_FIGMA_ENTRY" | grep -qw 'true'; then
  echo "[user-creates-spec] FAIL: AC7 — figma entry row not found after clicking Add" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac7.png"
  pwcli close
  exit 1
fi
echo "[user-creates-spec] AC7 PASS: Figma entry row appeared"

# Step 11: Fill Figma Link first, leave Name empty
pwcli run-code "async page => { await page.fill('input[name=\"figma-url\"]', 'https://figma.com/design/test123'); }"

# Step 12: Assert AC8 — Submit button disabled with incomplete figma (Name empty)
SUBMIT_DISABLED_FIGMA=$(pwcli eval "document.querySelector('[data-testid=create-spec-submit]').disabled")
if ! echo "$SUBMIT_DISABLED_FIGMA" | grep -qw 'true'; then
  echo "[user-creates-spec] FAIL: AC8 — submit button should be disabled with empty figma name" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac8.png"
  pwcli close
  exit 1
fi
echo "[user-creates-spec] AC8 PASS: Submit disabled with incomplete Figma entry"

# Step 13: Fill Figma Name to complete the entry
pwcli run-code "async page => { await page.fill('input[name=\"figma-name\"]', 'Hero Design'); }"

# Step 14: Assert AC9 — Submit now enabled with complete figma entry
SUBMIT_ENABLED_FIGMA=$(pwcli eval "!document.querySelector('[data-testid=create-spec-submit]').disabled")
if ! echo "$SUBMIT_ENABLED_FIGMA" | grep -qw 'true'; then
  echo "[user-creates-spec] FAIL: AC9 — submit button should be enabled after filling figma entry" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac9.png"
  pwcli close
  exit 1
fi
echo "[user-creates-spec] AC9 PASS: Submit enabled after completing Figma entry"

# Step 15: Take form snapshot
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/form-filled.yaml"

# Step 16: Assert AC4 negated — Submit button is now enabled
SUBMIT_ENABLED=$(pwcli eval "!document.querySelector('[data-testid=create-spec-submit]').disabled")
if ! echo "$SUBMIT_ENABLED" | grep -qw 'true'; then
  echo "[user-creates-spec] FAIL: AC4 — submit button should be enabled after filling fields" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac4-enabled.png"
  pwcli close
  exit 1
fi
echo "[user-creates-spec] AC4 PASS: Submit button enabled after filling fields"

# Step 17: Click the Create submit button and wait for panel to close
pwcli run-code "async page => { await page.click('[data-testid=\"create-spec-submit\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { state: 'hidden', timeout: 10000 }); }"

# Step 18: Assert AC5 — Create panel is gone after successful submission
PANEL_CLOSED=$(pwcli eval "!document.querySelector('[data-testid=create-spec-panel]')")
if ! echo "$PANEL_CLOSED" | grep -qw 'true'; then
  echo "[user-creates-spec] FAIL: AC5 — create-spec-panel still visible after submit" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac5.png"
  pwcli close
  exit 1
fi
echo "[user-creates-spec] AC5 PASS: Create panel closed after submission"

# Step 19: Assert AC6 — New spec card appears at top with status chip
NEW_CARD_STATUS=$(pwcli eval "document.querySelector('[data-testid=spec-card] [data-testid=chip]') ? document.querySelector('[data-testid=spec-card] [data-testid=chip]').textContent : ''")
if ! echo "$NEW_CARD_STATUS" | grep -qE '[A-Za-z]'; then
  echo "[user-creates-spec] FAIL: AC6 — no spec card chip found after creation" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac6.png"
  pwcli close
  exit 1
fi
echo "[user-creates-spec] AC6 PASS: New spec card chip text = $NEW_CARD_STATUS"

# Step 20: Take final screenshot
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/after-create.png"

# Step 21: Close browser
pwcli close

echo "[user-creates-spec] All acceptance criteria passed."
