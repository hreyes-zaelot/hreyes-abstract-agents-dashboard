#!/usr/bin/env bash
# user-views-specs-and-opens-detail.spec.sh — E2E scenario: authenticated user views specs list and opens detail panel
#
# Covers: web/src/app/(app)/specs/page.tsx web/src/components/organisms/SpecsList/SpecsList.tsx web/src/components/molecules/SpecCard/SpecCard.tsx web/src/components/organisms/SpecDetailPanel/SpecDetailPanel.tsx web/src/components/molecules/SidePanel/SidePanel.tsx web/src/components/organisms/CreateSpecPanel/CreateSpecPanel.tsx api/src/api/spec_routes.py api/src/services/spec_service.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/user-views-specs"
mkdir -p "$SCENARIO_ARTIFACTS"
FAILED=0

# ---------------------------------------------------------------------------
# Setup: Register user, create space, create initial spec
# ---------------------------------------------------------------------------

UNIQUE_EMAIL="viewspecs_$(date +%s)@example.com"
pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'View Specs User'); }"
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Create space
pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'E2E Test Space'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Create a spec via UI
pwcli run-code "async page => { await page.click('[data-testid=\"specs-create-button\"]'); await page.waitForSelector('[data-testid=\"create-spec-panel\"]', { timeout: 5000 }); }"
pwcli run-code "async page => { await page.fill('input[name=\"title\"]', 'E2E Setup Spec'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"markdown-editor-content\"]'); }"
pwcli run-code "async page => { await page.keyboard.type('Setup spec content for E2E view test.'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-spec-submit\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { state: 'hidden', timeout: 10000 }); await page.waitForSelector('[data-testid=\"spec-card\"]', { timeout: 10000 }); }"

SETUP_PATH=$(pwcli eval "window.location.pathname")
if ! echo "$SETUP_PATH" | grep -q '"/specs"'; then
  echo "[user-views-specs] SETUP FAIL: expected /specs after setup, got $SETUP_PATH" >&2
  pwcli close
  exit 1
fi

# ---------------------------------------------------------------------------
# Scenario: Absent elements on initial load
# ---------------------------------------------------------------------------

scenario_absent_initial() {
  # SpecDetailPanel side-panel must NOT be visible
  DETAIL_PANEL=$(pwcli eval "!!document.querySelector('[data-testid=side-panel]')")
  if echo "$DETAIL_PANEL" | grep -qw 'true'; then
    echo "[user-views-specs] FAIL: ABSENT - SpecDetailPanel (side-panel) visible on initial load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-absent-detail-panel.png"
    return 1
  fi

  # CreateSpecPanel must NOT be visible
  CREATE_PANEL=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-panel]')")
  if echo "$CREATE_PANEL" | grep -qw 'true'; then
    echo "[user-views-specs] FAIL: ABSENT - CreateSpecPanel visible on initial load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-absent-create-panel.png"
    return 1
  fi

  # No orphan modals or dialogs
  ABSENT_MODAL=$(pwcli eval "!!document.querySelector('[role=dialog], dialog[open]')")
  if echo "$ABSENT_MODAL" | grep -qw 'true'; then
    echo "[user-views-specs] FAIL: ABSENT - orphan modal or dialog visible on initial load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-absent-modal.png"
    return 1
  fi

  # No stale toast notifications
  ABSENT_TOAST=$(pwcli eval "!!document.querySelector('[data-testid*=toast], [role=alert]')")
  if echo "$ABSENT_TOAST" | grep -qw 'true'; then
    echo "[user-views-specs] FAIL: ABSENT - stale toast visible on initial load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-absent-toast.png"
    return 1
  fi

  # No loading spinners
  ABSENT_SPINNER=$(pwcli eval "!!document.querySelector('[data-testid=spec-detail-loading]')")
  if echo "$ABSENT_SPINNER" | grep -qw 'true'; then
    echo "[user-views-specs] FAIL: ABSENT - loading spinner visible on initial load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-absent-spinner.png"
    return 1
  fi

  # No error banners
  ABSENT_ERROR=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-error]')")
  if echo "$ABSENT_ERROR" | grep -qw 'true'; then
    echo "[user-views-specs] FAIL: ABSENT - error banner visible on initial load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-absent-error.png"
    return 1
  fi

  # No browser console errors
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[user-views-specs] FAIL: ABSENT - browser console errors on initial load: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-absent-console-errors.png"
    return 1
  fi
  return 0
}

echo "[user-views-specs] Running: Absent elements on initial load..."
if scenario_absent_initial; then
  echo "[user-views-specs] Absent initial check PASSED"
else
  echo "[user-views-specs] Absent initial check FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario A: Specs list displays correctly (AC1, AC2, AC2b)
# ---------------------------------------------------------------------------

scenario_a() {
  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/specs-list.yaml"

  # AC1: Page title visible
  TITLE=$(pwcli eval "document.querySelector('h1')?.textContent ?? ''")
  if echo "$TITLE" | grep -qw '""'; then
    echo "[user-views-specs] FAIL: AC1 - page h1 title not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-ac1.png"
    return 1
  fi

  # AC2: Spec card visible
  HAS_CARD=$(pwcli eval "!!document.querySelector('[data-testid=spec-card]')")
  if ! echo "$HAS_CARD" | grep -qw 'true'; then
    echo "[user-views-specs] FAIL: AC2 - no spec-card found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-ac2.png"
    return 1
  fi

  # AC2: Card shows Backlog status chip (pipeline status always Backlog in test env)
  HAS_BACKLOG=$(pwcli eval "!!document.querySelector('[data-testid=spec-card]')?.textContent?.includes('Backlog')")
  if ! echo "$HAS_BACKLOG" | grep -qw 'true'; then
    echo "[user-views-specs] FAIL: AC2 - card does not show Backlog status" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-ac2-chip.png"
    return 1
  fi

  # AC2b: No Tokens column visible on spec cards
  HAS_TOKENS_COL=$(pwcli eval "!!document.querySelector('[data-testid=spec-card-tokens]')")
  if echo "$HAS_TOKENS_COL" | grep -qw 'true'; then
    echo "[user-views-specs] FAIL: AC2b - spec-card-tokens column should not be present" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-ac2b-tokens.png"
    return 1
  fi

  # AC2b: No Cost column visible on spec cards
  HAS_COST_COL=$(pwcli eval "!!document.querySelector('[data-testid=spec-card-cost]')")
  if echo "$HAS_COST_COL" | grep -qw 'true'; then
    echo "[user-views-specs] FAIL: AC2b - spec-card-cost column should not be present" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-ac2b-cost.png"
    return 1
  fi

  return 0
}

echo "[user-views-specs] Running Scenario A: Specs list..."
if scenario_a; then
  echo "[user-views-specs] Scenario A PASSED"
else
  echo "[user-views-specs] Scenario A FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario B: Open detail panel (AC3, AC4)
# ---------------------------------------------------------------------------

scenario_b() {
  pwcli run-code "async page => { await page.click('[data-testid=\"spec-card-id\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { timeout: 5000 }); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"
  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/detail-panel.yaml"

  # AC3: side-panel is open
  HAS_PANEL=$(pwcli eval "!!document.querySelector('[data-testid=side-panel]')")
  if ! echo "$HAS_PANEL" | grep -qw 'true'; then
    echo "[user-views-specs] FAIL: AC3 - side-panel not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac3.png"
    return 1
  fi

  # AC3: spec-detail-header visible
  HAS_HEADER=$(pwcli eval "!!document.querySelector('[data-testid=spec-detail-header]')")
  if ! echo "$HAS_HEADER" | grep -qw 'true'; then
    echo "[user-views-specs] FAIL: AC3 - spec-detail-header not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac3-header.png"
    return 1
  fi

  # AC4: spec-detail-content visible
  HAS_CONTENT=$(pwcli eval "!!document.querySelector('[data-testid=spec-detail-content]')")
  if ! echo "$HAS_CONTENT" | grep -qw 'true'; then
    echo "[user-views-specs] FAIL: AC4 - spec-detail-content not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac4.png"
    return 1
  fi

  # Absent: loading spinner not visible after data loads
  ABSENT_SPINNER=$(pwcli eval "!!document.querySelector('[data-testid=spec-detail-loading]')")
  if echo "$ABSENT_SPINNER" | grep -qw 'true'; then
    echo "[user-views-specs] FAIL: ABSENT - loading spinner still visible after data loaded" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-spinner.png"
    return 1
  fi

  # Absent: CreateSpecPanel NOT visible while detail panel is open
  CREATE_PANEL=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-panel]')")
  if echo "$CREATE_PANEL" | grep -qw 'true'; then
    echo "[user-views-specs] FAIL: ABSENT - CreateSpecPanel visible while detail panel is open" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-create.png"
    return 1
  fi
  return 0
}

echo "[user-views-specs] Running Scenario B: Open detail panel..."
if scenario_b; then
  echo "[user-views-specs] Scenario B PASSED"
else
  echo "[user-views-specs] Scenario B FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario C: Close detail panel (AC6)
# ---------------------------------------------------------------------------

scenario_c() {
  pwcli run-code "async page => { await page.click('[aria-label=\"Close panel\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { state: 'hidden', timeout: 5000 }); }"

  # AC6: side-panel is gone
  PANEL_GONE=$(pwcli eval "!document.querySelector('[data-testid=side-panel]')")
  if ! echo "$PANEL_GONE" | grep -qw 'true'; then
    echo "[user-views-specs] FAIL: AC6 - side-panel still visible after close" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-ac6.png"
    return 1
  fi

  # Absent: no orphan backdrop after panel close
  ABSENT_BACKDROP=$(pwcli eval "!!document.querySelector('[data-testid=side-panel-backdrop], .backdrop')")
  if echo "$ABSENT_BACKDROP" | grep -qw 'true'; then
    echo "[user-views-specs] FAIL: ABSENT - orphan backdrop visible after panel close" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-absent-backdrop.png"
    return 1
  fi

  # Absent: no browser console errors
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[user-views-specs] FAIL: ABSENT - browser console errors after panel close: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-console-errors.png"
    return 1
  fi

  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/after-close.png"
  return 0
}

echo "[user-views-specs] Running Scenario C: Close detail panel..."
if scenario_c; then
  echo "[user-views-specs] Scenario C PASSED"
else
  echo "[user-views-specs] Scenario C FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Teardown
# ---------------------------------------------------------------------------

echo "[user-views-specs] Teardown..."
pwcli close 2>/dev/null || true

[ "$FAILED" -eq 0 ]
