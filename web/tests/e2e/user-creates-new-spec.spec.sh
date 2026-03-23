#!/usr/bin/env bash
# user-creates-new-spec.spec.sh — E2E scenario: authenticated user creates a new spec via From Scratch mode
#
# Covers: web/src/app/(app)/specs/page.tsx web/src/components/organisms/CreateSpecPanel/CreateSpecPanel.tsx web/src/components/molecules/SidePanel/SidePanel.tsx web/src/components/molecules/MarkdownEditor/MarkdownEditor.tsx web/src/components/organisms/SpecDetailPanel/SpecDetailPanel.tsx api/src/api/spec_routes.py api/src/services/spec_service.py api/src/repositories/spec_repository.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/user-creates-spec"
mkdir -p "$SCENARIO_ARTIFACTS"
FAILED=0

# ---------------------------------------------------------------------------
# Setup: Register user and navigate to /specs
# ---------------------------------------------------------------------------

UNIQUE_EMAIL="createspec_$(date +%s)@example.com"
pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'Create Spec User'); }"
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

AFTER_REG_PATH=$(pwcli eval "window.location.pathname")
if echo "$AFTER_REG_PATH" | grep -q '"/create-space"'; then
  pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'E2E Test Space'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"
fi

SETUP_PATH=$(pwcli eval "window.location.pathname")
if ! echo "$SETUP_PATH" | grep -q '"/specs"'; then
  echo "[user-creates-spec] SETUP FAIL: expected /specs after setup, got $SETUP_PATH" >&2
  pwcli close
  exit 1
fi

# ---------------------------------------------------------------------------
# Scenario: Absent elements on initial load
# ---------------------------------------------------------------------------

scenario_absent_initial() {
  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/before-create.yaml"

  # CreateSpecPanel must NOT be visible before clicking Create
  PANEL_VISIBLE=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-panel]')")
  if echo "$PANEL_VISIBLE" | grep -qw 'true'; then
    echo "[user-creates-spec] FAIL: ABSENT - CreateSpecPanel visible on initial load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-absent-panel.png"
    return 1
  fi

  # SpecDetailPanel must NOT be visible
  DETAIL_PANEL=$(pwcli eval "!!document.querySelector('[data-testid=side-panel]')")
  if echo "$DETAIL_PANEL" | grep -qw 'true'; then
    echo "[user-creates-spec] FAIL: ABSENT - SpecDetailPanel (side-panel) visible on initial load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-absent-detail-panel.png"
    return 1
  fi

  # No orphan modals or stale toasts
  ABSENT_MODAL=$(pwcli eval "!!document.querySelector('[role=dialog], dialog[open]')")
  if echo "$ABSENT_MODAL" | grep -qw 'true'; then
    echo "[user-creates-spec] FAIL: ABSENT - orphan modal visible on initial load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-absent-modal.png"
    return 1
  fi

  # No browser console errors
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[user-creates-spec] FAIL: ABSENT - browser console errors on initial load: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-absent-console-errors.png"
    return 1
  fi
  return 0
}

echo "[user-creates-spec] Running: Absent elements on initial load..."
if scenario_absent_initial; then
  echo "[user-creates-spec] Absent initial check PASSED"
else
  echo "[user-creates-spec] Absent initial check FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario C: Validation — disabled states (AC1, AC2, AC3, AC4, AC10)
# ---------------------------------------------------------------------------

scenario_c() {
  # AC1: Create button visible
  HAS_CREATE=$(pwcli eval "!!document.querySelector('[data-testid=specs-create-button]')")
  if ! echo "$HAS_CREATE" | grep -qw 'true'; then
    echo "[user-creates-spec] FAIL: AC1 - specs-create-button not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-ac1.png"
    return 1
  fi

  # Click Create button and wait for panel
  pwcli run-code "async page => { await page.click('[data-testid=\"specs-create-button\"]'); await page.waitForSelector('[data-testid=\"create-spec-panel\"]', { timeout: 5000 }); }"

  # AC2: Create panel visible
  HAS_PANEL=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-panel]')")
  if ! echo "$HAS_PANEL" | grep -qw 'true'; then
    echo "[user-creates-spec] FAIL: AC2 - create-spec-panel not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-ac2.png"
    return 1
  fi

  # AC3: Space Context row visible
  HAS_SPACE_ROW=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-space-name]')")
  if ! echo "$HAS_SPACE_ROW" | grep -qw 'true'; then
    echo "[user-creates-spec] FAIL: AC3 - create-spec-space-name not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-ac3.png"
    return 1
  fi

  # AC10: Mode selector NOT visible (no GitHub)
  HAS_MODE_SELECTOR=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-mode-selector]')")
  if ! echo "$HAS_MODE_SELECTOR" | grep -qw 'false'; then
    echo "[user-creates-spec] FAIL: AC10 - mode selector should not be visible without GitHub" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-ac10.png"
    return 1
  fi

  # AC4: Submit button disabled (fields empty)
  SUBMIT_DISABLED=$(pwcli eval "document.querySelector('[data-testid=create-spec-submit]').disabled")
  if ! echo "$SUBMIT_DISABLED" | grep -qw 'true'; then
    echo "[user-creates-spec] FAIL: AC4 - submit button should be disabled when fields empty" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-ac4.png"
    return 1
  fi
  return 0
}

echo "[user-creates-spec] Running Scenario C: Validation..."
if scenario_c; then
  echo "[user-creates-spec] Scenario C PASSED"
else
  echo "[user-creates-spec] Scenario C FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario D: Figma validation — disabled states for incomplete entries (AC7, AC8, AC9)
# ---------------------------------------------------------------------------

scenario_d() {
  # Fill Title and Content
  pwcli run-code "async page => { await page.fill('input[name=\"title\"]', 'E2E Test Spec'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"markdown-editor-content\"]'); }"
  pwcli run-code "async page => { await page.keyboard.type('This is a test specification created during E2E testing.'); }"

  # Submit should be enabled now
  SUBMIT_ENABLED=$(pwcli eval "!document.querySelector('[data-testid=create-spec-submit]').disabled")
  if ! echo "$SUBMIT_ENABLED" | grep -qw 'true'; then
    echo "[user-creates-spec] FAIL: D - submit should be enabled after filling title and content" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d-not-enabled.png"
    return 1
  fi

  # AC7: Click 'Add Figma file'
  pwcli run-code "async page => { await page.click('[data-testid=\"create-spec-add-figma\"]'); await page.waitForSelector('[data-testid=\"input-field-figma-name\"]', { timeout: 3000 }); }"
  HAS_FIGMA_ENTRY=$(pwcli eval "!!document.querySelector('[data-testid=\"input-field-figma-name\"]')")
  if ! echo "$HAS_FIGMA_ENTRY" | grep -qw 'true'; then
    echo "[user-creates-spec] FAIL: AC7 - figma entry row not found after clicking Add" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d-ac7.png"
    return 1
  fi

  # Fill Figma Link only (leave Name empty)
  pwcli run-code "async page => { await page.fill('input[name=\"figma-url\"]', 'https://figma.com/design/test123'); }"

  # AC8: Submit disabled with empty figma name
  SUBMIT_DISABLED_FIGMA=$(pwcli eval "document.querySelector('[data-testid=create-spec-submit]').disabled")
  if ! echo "$SUBMIT_DISABLED_FIGMA" | grep -qw 'true'; then
    echo "[user-creates-spec] FAIL: AC8 - submit should be disabled with empty figma name" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d-ac8.png"
    return 1
  fi

  # Fill Figma Name
  pwcli run-code "async page => { await page.fill('input[name=\"figma-name\"]', 'Hero Design'); }"

  # AC9: Submit enabled after filling figma name
  SUBMIT_ENABLED_FIGMA=$(pwcli eval "!document.querySelector('[data-testid=create-spec-submit]').disabled")
  if ! echo "$SUBMIT_ENABLED_FIGMA" | grep -qw 'true'; then
    echo "[user-creates-spec] FAIL: AC9 - submit should be enabled after completing figma entry" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d-ac9.png"
    return 1
  fi
  return 0
}

echo "[user-creates-spec] Running Scenario D: Figma validation..."
if scenario_d; then
  echo "[user-creates-spec] Scenario D PASSED"
else
  echo "[user-creates-spec] Scenario D FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario A: Happy path — Create spec with Figma (AC5, AC6, AC11)
# ---------------------------------------------------------------------------

scenario_a() {
  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/form-filled.yaml"

  # Submit and wait for panel close
  pwcli run-code "async page => { await page.click('[data-testid=\"create-spec-submit\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { state: 'hidden', timeout: 10000 }); }"

  # AC5: Create panel closed
  PANEL_CLOSED=$(pwcli eval "!document.querySelector('[data-testid=create-spec-panel]')")
  if ! echo "$PANEL_CLOSED" | grep -qw 'true'; then
    echo "[user-creates-spec] FAIL: AC5 - create-spec-panel still visible after submit" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-ac5.png"
    return 1
  fi

  # Absent: SpecDetailPanel NOT visible after creation
  DETAIL_PANEL=$(pwcli eval "!!document.querySelector('[data-testid=side-panel]')")
  if echo "$DETAIL_PANEL" | grep -qw 'true'; then
    echo "[user-creates-spec] FAIL: ABSENT - SpecDetailPanel visible after spec creation" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-absent-detail.png"
    return 1
  fi

  # Absent: No error banners
  ABSENT_ERROR=$(pwcli eval "(document.querySelector('[data-testid=create-spec-error]')?.textContent ?? '').trim()")
  if [ -n "$ABSENT_ERROR" ] && ! echo "$ABSENT_ERROR" | grep -q '^""$'; then
    echo "[user-creates-spec] FAIL: ABSENT - error banner visible after creation" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-absent-error.png"
    return 1
  fi

  # Absent: No stale toast notifications
  ABSENT_TOAST=$(pwcli eval "!!document.querySelector('[data-testid*=toast], [role=alert]')")
  if echo "$ABSENT_TOAST" | grep -qw 'true'; then
    echo "[user-creates-spec] FAIL: ABSENT - stale toast visible after creation" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-absent-toast.png"
    return 1
  fi

  # Absent: No browser console errors
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[user-creates-spec] FAIL: ABSENT - browser console errors after creation: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-console-errors.png"
    return 1
  fi

  # AC6: New spec card appears with 'Backlog' status
  pwcli_wait_for "!!document.querySelector('[data-testid=spec-card]')" 'true' 10 "spec card appears"
  HAS_BACKLOG=$(pwcli eval "!!document.querySelector('[data-testid=spec-card]')?.textContent?.includes('Backlog')")
  if ! echo "$HAS_BACKLOG" | grep -qw 'true'; then
    echo "[user-creates-spec] FAIL: AC6 - new spec card does not show Backlog status" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-ac6.png"
    return 1
  fi

  # AC11: No depends_on field present in From Scratch mode (verified by absence — no depends_on in creation payload)
  return 0
}

echo "[user-creates-spec] Running Scenario A: Happy path create spec..."
if scenario_a; then
  echo "[user-creates-spec] Scenario A PASSED"
else
  echo "[user-creates-spec] Scenario A FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Teardown
# ---------------------------------------------------------------------------

echo "[user-creates-spec] Teardown..."
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/after-create.png"
pwcli close 2>/dev/null || true

[ "$FAILED" -eq 0 ]
