#!/usr/bin/env bash
# user-creates-and-views-run.spec.sh — E2E scenario: authenticated user creates a run and views it in the detail panel
#
# Covers: web/src/app/(app)/runs/page.tsx web/src/components/organisms/CreateRunPanel/CreateRunPanel.tsx web/src/components/molecules/RunCard/RunCard.tsx web/src/components/organisms/RunDetailPanel/RunDetailPanel.tsx web/src/components/organisms/LogViewerModal/LogViewerModal.tsx
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/user-creates-views-run"
mkdir -p "$SCENARIO_ARTIFACTS"
FAILED=0

# ---------------------------------------------------------------------------
# Setup: Register user and create space
# ---------------------------------------------------------------------------

UNIQUE_EMAIL="createrun_$(date +%s)@example.com"
pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'Create Run User'); }"
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Handle SpaceGuard redirect
pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'E2E Test Space'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

SETUP_PATH=$(pwcli eval "window.location.pathname")
if ! echo "$SETUP_PATH" | grep -q '"/specs"'; then
  echo "[user-creates-views-run] SETUP FAIL: expected /specs after setup, got $SETUP_PATH" >&2
  pwcli close
  exit 1
fi

# ---------------------------------------------------------------------------
# Scenario A-1: Create prerequisite specs for the run
# ---------------------------------------------------------------------------

scenario_a1() {
  pwcli run-code "async page => { await page.goto('${E2E_BASE_URL}/specs'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

  # Create first spec: Spec Alpha
  pwcli run-code "async page => { await page.click('[data-testid=\"specs-create-button\"]'); await page.waitForSelector('[data-testid=\"create-spec-panel\"]', { timeout: 5000 }); }"
  pwcli run-code "async page => { await page.fill('input[name=\"title\"]', 'Spec Alpha'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"markdown-editor-content\"]'); }"
  pwcli run-code "async page => { await page.keyboard.type('First spec for run test.'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"create-spec-submit\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { state: 'hidden', timeout: 10000 }); await page.waitForSelector('[data-testid=\"spec-card\"]', { timeout: 10000 }); }"

  # Create second spec: Spec Beta
  pwcli run-code "async page => { await page.click('[data-testid=\"specs-create-button\"]'); await page.waitForSelector('[data-testid=\"create-spec-panel\"]', { timeout: 5000 }); }"
  pwcli run-code "async page => { await page.fill('input[name=\"title\"]', 'Spec Beta'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"markdown-editor-content\"]'); }"
  pwcli run-code "async page => { await page.keyboard.type('Second spec for run test.'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"create-spec-submit\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { state: 'hidden', timeout: 10000 }); }"

  # Create third spec: Spec Gamma
  pwcli run-code "async page => { await page.click('[data-testid=\"specs-create-button\"]'); await page.waitForSelector('[data-testid=\"create-spec-panel\"]', { timeout: 5000 }); }"
  pwcli run-code "async page => { await page.fill('input[name=\"title\"]', 'Spec Gamma'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"markdown-editor-content\"]'); }"
  pwcli run-code "async page => { await page.keyboard.type('Third spec for run test.'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"create-spec-submit\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { state: 'hidden', timeout: 10000 }); }"

  SPEC_CARDS=$(pwcli eval "document.querySelectorAll('[data-testid=spec-card]').length")
  if ! echo "$SPEC_CARDS" | grep -qE '[3-9]'; then
    echo "[user-creates-views-run] FAIL: A-1 - expected at least 3 spec cards after creation, got $SPEC_CARDS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a1-spec-cards.png"
    return 1
  fi
  return 0
}

echo "[user-creates-views-run] Running Scenario A-1: Create prerequisite specs..."
if scenario_a1; then
  echo "[user-creates-views-run] Scenario A-1 PASSED"
else
  echo "[user-creates-views-run] Scenario A-1 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario A-2: Create "Baseline Run" with Spec Alpha (for "Starting from" options)
# ---------------------------------------------------------------------------

scenario_a2() {
  pwcli run-code "async page => { await page.goto('${E2E_BASE_URL}/runs'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"runs-create-button\"]'); await page.waitForSelector('[data-testid=\"create-run-panel\"]', { timeout: 5000 }); }"
  pwcli run-code "async page => { await page.fill('input[name=\"run-name\"]', 'Baseline Run'); }"

  # Select Spec Alpha only
  pwcli run-code "async page => {
    const btns = await page.locator('[data-testid=create-run-available-specs] button[aria-label*=\"Spec Alpha\"]').all();
    if (btns.length > 0) await btns[0].click();
  }"

  pwcli run-code "async page => { await page.click('[data-testid=\"create-run-submit\"]'); await page.waitForSelector('[data-testid=\"create-run-panel\"]', { state: 'hidden', timeout: 10000 }); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

  HAS_CARD=$(pwcli eval "!!document.querySelector('[data-testid=run-card]')")
  if ! echo "$HAS_CARD" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: A-2 - Baseline Run card not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a2-baseline-card.png"
    return 1
  fi
  return 0
}

echo "[user-creates-views-run] Running Scenario A-2: Create Baseline Run..."
if scenario_a2; then
  echo "[user-creates-views-run] Scenario A-2 PASSED"
else
  echo "[user-creates-views-run] Scenario A-2 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario B-1: Empty state visible on runs page (AC1)
# ---------------------------------------------------------------------------

scenario_b1() {
  pwcli run-code "async page => { await page.click('[data-testid=\"nav-button-runs\"]'); await page.waitForSelector('[data-testid=\"runs-page\"]', { timeout: 10000 }); }"
  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/empty-state.yaml"

  HAS_EMPTY=$(pwcli eval "!!document.querySelector('[data-testid=runs-empty-state]')")
  if ! echo "$HAS_EMPTY" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: AC1 - runs-empty-state not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b1-ac1.png"
    return 1
  fi

  # Absent: no stale toasts
  ABSENT_TOAST=$(pwcli eval "!!document.querySelector('[data-testid*=toast], [role=alert]')")
  if echo "$ABSENT_TOAST" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: ABSENT - stale toast visible on runs page" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b1-absent-toast.png"
    return 1
  fi

  # Absent: no loading spinners after page loads
  ABSENT_SPINNER=$(pwcli eval "!!document.querySelector('[data-testid*=loading], [aria-label=Loading], [role=progressbar]')")
  if echo "$ABSENT_SPINNER" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: ABSENT - loading spinner visible on runs page" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b1-absent-spinner.png"
    return 1
  fi
  return 0
}

echo "[user-creates-views-run] Running Scenario B-1: Empty state visible..."
if scenario_b1; then
  echo "[user-creates-views-run] Scenario B-1 PASSED"
else
  echo "[user-creates-views-run] Scenario B-1 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario B-2: CreateRunPanel NOT visible before user clicks create (AC7)
# ---------------------------------------------------------------------------

scenario_b2() {
  CREATE_RUN_PANEL=$(pwcli eval "!!document.querySelector('[data-testid=create-run-panel]')")
  if echo "$CREATE_RUN_PANEL" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: AC7 - CreateRunPanel visible before user clicks create button" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b2-ac7.png"
    return 1
  fi

  # Absent: no error banners
  ABSENT_ERROR=$(pwcli eval "!!document.querySelector('[data-testid*=error]')")
  if echo "$ABSENT_ERROR" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: ABSENT - error banner visible on runs page" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b2-absent-error.png"
    return 1
  fi
  return 0
}

echo "[user-creates-views-run] Running Scenario B-2: CreateRunPanel not visible initially..."
if scenario_b2; then
  echo "[user-creates-views-run] Scenario B-2 PASSED"
else
  echo "[user-creates-views-run] Scenario B-2 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario C-1: Open Create Run panel and verify disabled state (AC2, AC6)
# ---------------------------------------------------------------------------

scenario_c1() {
  pwcli run-code "async page => { await page.click('[data-testid=\"runs-create-button\"]'); await page.waitForSelector('[data-testid=\"create-run-panel\"]', { timeout: 5000 }); }"
  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/create-panel.yaml"

  HAS_PANEL=$(pwcli eval "!!document.querySelector('[data-testid=create-run-panel]')")
  if ! echo "$HAS_PANEL" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: AC2 - create-run-panel not visible" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c1-ac2.png"
    return 1
  fi

  # AC2: Available specs list visible
  HAS_SPECS=$(pwcli eval "!!document.querySelector('[data-testid=create-run-available-specs]')")
  if ! echo "$HAS_SPECS" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: AC2 - create-run-available-specs not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c1-available-specs.png"
    return 1
  fi

  # AC9: Starting from selector present and defaults to "Main branch"
  HAS_STARTING_FROM=$(pwcli eval "!!document.querySelector('[data-testid=create-run-starting-from]')")
  if ! echo "$HAS_STARTING_FROM" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: AC9 - create-run-starting-from selector not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c1-ac9-missing.png"
    return 1
  fi

  STARTING_FROM_TEXT=$(pwcli eval "document.querySelector('[data-testid=create-run-starting-from] [data-testid=dropdown-trigger]')?.textContent?.trim()")
  if ! echo "$STARTING_FROM_TEXT" | grep -qi 'main branch'; then
    echo "[user-creates-views-run] FAIL: AC9 - starting-from does not default to Main branch, got $STARTING_FROM_TEXT" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c1-ac9-default.png"
    return 1
  fi

  # AC6: Submit button disabled when 0 specs selected
  SUBMIT_DISABLED=$(pwcli eval "document.querySelector('[data-testid=create-run-submit]')?.disabled")
  if ! echo "$SUBMIT_DISABLED" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: AC6 - create-run-submit should be disabled with 0 specs selected" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c1-ac6.png"
    return 1
  fi
  return 0
}

echo "[user-creates-views-run] Running Scenario C-1: Open Create Run panel..."
if scenario_c1; then
  echo "[user-creates-views-run] Scenario C-1 PASSED"
else
  echo "[user-creates-views-run] Scenario C-1 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario C-2: Select specs and verify enabled state and dependency labels (AC3, AC6)
# ---------------------------------------------------------------------------

scenario_c2() {
  # Fill run name
  pwcli run-code "async page => { await page.fill('input[name=\"run-name\"]', 'My First Run'); }"

  # AC11: Spec Alpha should NOT be in available list (it's assigned to Baseline Run)
  ALPHA_IN_LIST=$(pwcli eval "Array.from(document.querySelectorAll('[data-testid=create-run-available-specs] *')).some(el => el.textContent?.includes('Spec Alpha'))")
  if echo "$ALPHA_IN_LIST" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: AC11 - Spec Alpha should be excluded (already in Baseline Run)" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c2-ac11-alpha-visible.png"
    return 1
  fi

  # Select first available spec (Spec Beta or Gamma) by clicking its add button
  pwcli run-code "async page => { const firstBtn = await page.\$('[data-testid=create-run-available-specs] button'); if (firstBtn) await firstBtn.click(); }"

  # AC6: Submit button enabled after 1 spec selected
  SUBMIT_ENABLED=$(pwcli eval "!document.querySelector('[data-testid=create-run-submit]')?.disabled")
  if ! echo "$SUBMIT_ENABLED" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: AC6 - submit should be enabled with 1 spec selected" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c2-ac6-not-enabled.png"
    return 1
  fi

  # Select second available spec
  pwcli run-code "async page => { const firstBtn = await page.\$('[data-testid=create-run-available-specs] button'); if (firstBtn) await firstBtn.click(); }"
  return 0
}

echo "[user-creates-views-run] Running Scenario C-2: Select specs..."
if scenario_c2; then
  echo "[user-creates-views-run] Scenario C-2 PASSED"
else
  echo "[user-creates-views-run] Scenario C-2 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario C-3: Submit run and verify card appears (AC4)
# ---------------------------------------------------------------------------

scenario_c3() {
  pwcli run-code "async page => { await page.click('[data-testid=\"create-run-submit\"]'); await page.waitForSelector('[data-testid=\"create-run-panel\"]', { state: 'hidden', timeout: 10000 }); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"
  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/after-create.yaml"

  HAS_CARD=$(pwcli eval "!!document.querySelector('[data-testid=run-card]')")
  if ! echo "$HAS_CARD" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: AC4 - run-card not found after creation" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c3-ac4.png"
    return 1
  fi

  # AC4: Card shows Draft status
  HAS_DRAFT=$(pwcli eval "!!document.querySelector('[data-testid=run-card]')?.textContent?.includes('Draft')")
  if ! echo "$HAS_DRAFT" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: AC4 - run card does not show Draft status" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c3-draft.png"
    return 1
  fi

  # AC4: Card shows 2 specs
  HAS_SPEC_COUNT=$(pwcli eval "!!document.querySelector('[data-testid=run-card]')?.textContent?.includes('2 specs')")
  if ! echo "$HAS_SPEC_COUNT" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: AC4 - run card does not show correct spec count (2 specs)" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c3-spec-count.png"
    return 1
  fi

  # Absent: no stale toasts after creation
  ABSENT_TOAST=$(pwcli eval "!!document.querySelector('[data-testid*=toast], [role=alert]')")
  if echo "$ABSENT_TOAST" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: ABSENT - stale toast visible after run creation" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c3-absent-toast.png"
    return 1
  fi
  return 0
}

echo "[user-creates-views-run] Running Scenario C-3: Submit run and verify card..."
if scenario_c3; then
  echo "[user-creates-views-run] Scenario C-3 PASSED"
else
  echo "[user-creates-views-run] Scenario C-3 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario D-1: Open run detail panel and verify (AC5, AC8)
# ---------------------------------------------------------------------------

scenario_d1() {
  # AC8: RunDetailPanel NOT visible before clicking run card
  RUN_DETAIL=$(pwcli eval "!!document.querySelector('[data-testid=run-detail-panel]')")
  if echo "$RUN_DETAIL" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: AC8 - RunDetailPanel visible before clicking run card" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d1-ac8-visible.png"
    return 1
  fi

  # Close any lingering log viewer
  pwcli run-code "async page => { const closeBtn = await page.\$('[aria-label=\"Close log viewer\"]'); if (closeBtn) { await closeBtn.click({ force: true }); await page.waitForTimeout(300); } }"

  # Click run card
  pwcli eval "document.querySelector('[data-testid=run-card]').click()"
  pwcli run-code "async page => { await page.waitForSelector('[data-testid=\"run-detail-panel\"]', { timeout: 5000 }); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"
  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/detail-panel.yaml"

  HAS_PANEL=$(pwcli eval "!!document.querySelector('[data-testid=run-detail-panel]')")
  if ! echo "$HAS_PANEL" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: AC5 - run-detail-panel not found after clicking run card" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d1-ac5.png"
    return 1
  fi

  # AC10: Starting from shown in detail panel (defaults to "Main branch" for run created without starting point)
  STARTING_FROM_TEXT=$(pwcli eval "document.querySelector('[data-testid=run-detail-panel]')?.textContent")
  if ! echo "$STARTING_FROM_TEXT" | grep -qi 'starting from'; then
    echo "[user-creates-views-run] FAIL: AC10 - Starting from label not found in run detail panel" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d1-ac10.png"
    return 1
  fi

  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/detail-panel.png"
  return 0
}

echo "[user-creates-views-run] Running Scenario D-1: Open run detail panel..."
if scenario_d1; then
  echo "[user-creates-views-run] Scenario D-1 PASSED"
else
  echo "[user-creates-views-run] Scenario D-1 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario D-2: Close run detail panel and verify it disappears
# ---------------------------------------------------------------------------

scenario_d2() {
  pwcli run-code "async page => { await page.click('[aria-label=\"Close panel\"]'); await page.waitForSelector('[data-testid=\"run-detail-panel\"]', { state: 'hidden', timeout: 5000 }); }"

  PANEL_GONE=$(pwcli eval "!document.querySelector('[data-testid=run-detail-panel]')")
  if ! echo "$PANEL_GONE" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: D-2 - run-detail-panel still visible after close" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d2-panel-not-closed.png"
    return 1
  fi

  # Absent: no orphan overlays after close
  ABSENT_OVERLAY=$(pwcli eval "!!document.querySelector('[role=dialog], dialog[open]')")
  if echo "$ABSENT_OVERLAY" | grep -qw 'true'; then
    echo "[user-creates-views-run] FAIL: ABSENT - orphan overlay remains after panel close" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d2-absent-overlay.png"
    return 1
  fi

  # Absent: no browser console errors
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[user-creates-views-run] FAIL: ABSENT - browser console errors after panel close: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d2-console-errors.png"
    return 1
  fi
  return 0
}

echo "[user-creates-views-run] Running Scenario D-2: Close run detail panel..."
if scenario_d2; then
  echo "[user-creates-views-run] Scenario D-2 PASSED"
else
  echo "[user-creates-views-run] Scenario D-2 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Teardown
# ---------------------------------------------------------------------------

echo "[user-creates-views-run] Teardown..."
pwcli close 2>/dev/null || true

[ "$FAILED" -eq 0 ]
