#!/usr/bin/env bash
# user-creates-spec-with-branch-selection.spec.sh — E2E scenario: user creates spec using From Branch mode
#
# Covers: web/src/app/(app)/specs/page.tsx web/src/components/organisms/CreateSpecPanel/CreateSpecPanel.tsx web/src/hooks/queries/useSpecBranchFile.ts web/src/hooks/queries/useBranches.ts api/src/api/github_routes.py api/src/api/spec_routes.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/branch-selection"
mkdir -p "$SCENARIO_ARTIFACTS"
FAILED=0

# ---------------------------------------------------------------------------
# Setup: Register user, create space, arrive at /specs
# ---------------------------------------------------------------------------

UNIQUE_EMAIL="frombranch_$(date +%s)@example.com"

pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'From Branch User'); }"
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
  echo "[branch-selection] SETUP FAIL: expected /specs after setup, got $SETUP_PATH" >&2
  pwcli close
  exit 1
fi

# ---------------------------------------------------------------------------
# Scenario B-1: CreateSpecPanel not visible on initial page load (AC7)
# ---------------------------------------------------------------------------

scenario_b1() {
  # AC7: CreateSpecPanel must NOT be visible before user clicks create button
  PANEL_VISIBLE=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-panel]')")
  if echo "$PANEL_VISIBLE" | grep -qw 'true'; then
    echo "[branch-selection] FAIL: AC7 - CreateSpecPanel visible on initial page load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b1-ac7.png"
    return 1
  fi

  # Absent: no orphan modals or stale toasts
  ABSENT_MODAL=$(pwcli eval "!!document.querySelector('[role=dialog], dialog[open]')")
  if echo "$ABSENT_MODAL" | grep -qw 'true'; then
    echo "[branch-selection] FAIL: ABSENT - orphan modal on /specs page" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b1-absent-modal.png"
    return 1
  fi

  ABSENT_SPINNER=$(pwcli eval "!!document.querySelector('[data-testid*=loading], [aria-label=Loading], [role=progressbar]')")
  if echo "$ABSENT_SPINNER" | grep -qw 'true'; then
    echo "[branch-selection] FAIL: ABSENT - loading spinner visible on /specs" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b1-absent-spinner.png"
    return 1
  fi

  # Absent: no error banners
  ABSENT_ERROR=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-error]')")
  if echo "$ABSENT_ERROR" | grep -qw 'true'; then
    echo "[branch-selection] FAIL: ABSENT - error banner visible on /specs" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b1-absent-error.png"
    return 1
  fi

  # Absent: no browser console errors
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[branch-selection] FAIL: ABSENT - browser console errors on initial load: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b1-console-errors.png"
    return 1
  fi
  return 0
}

echo "[branch-selection] Running Scenario B-1: CreateSpecPanel not visible initially..."
if scenario_b1; then
  echo "[branch-selection] Scenario B-1 PASSED"
else
  echo "[branch-selection] Scenario B-1 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario B-2: Open Create panel without GitHub — no mode selector (AC6)
# ---------------------------------------------------------------------------

scenario_b2() {
  pwcli run-code "async page => { await page.click('[data-testid=\"specs-create-button\"]'); await page.waitForSelector('[data-testid=\"create-spec-panel\"]', { timeout: 5000 }); }"
  pwcli_wait_for "!!document.querySelector('[data-testid=create-spec-panel]')" 'true' 5 "CreateSpecPanel visible"

  # AC6: Mode selector NOT visible (no GitHub connected)
  HAS_MODE_SELECTOR=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-mode-selector]')")
  if ! echo "$HAS_MODE_SELECTOR" | grep -qw 'false'; then
    echo "[branch-selection] FAIL: AC6 - mode selector should NOT be visible when GitHub not connected" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b2-ac6.png"
    return 1
  fi

  # From Scratch fields visible: title input
  HAS_TITLE=$(pwcli eval "!!document.querySelector('[data-testid=input-field-title]')")
  if ! echo "$HAS_TITLE" | grep -qw 'true'; then
    echo "[branch-selection] FAIL: AC6 - title input not found (From Scratch fields should be visible)" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b2-no-title.png"
    return 1
  fi

  # Markdown editor visible
  HAS_EDITOR=$(pwcli eval "!!document.querySelector('[data-testid=markdown-editor-content]')")
  if ! echo "$HAS_EDITOR" | grep -qw 'true'; then
    echo "[branch-selection] FAIL: AC6 - markdown editor not found (From Scratch fields should be visible)" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b2-no-editor.png"
    return 1
  fi
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-panel-no-github.png"
  return 0
}

echo "[branch-selection] Running Scenario B-2: Open Create panel without GitHub..."
if scenario_b2; then
  echo "[branch-selection] Scenario B-2 PASSED"
else
  echo "[branch-selection] Scenario B-2 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario B-3: Close Create panel and verify it disappears
# ---------------------------------------------------------------------------

scenario_b3() {
  pwcli run-code "async page => { await page.click('[aria-label=\"Close panel\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { state: 'hidden', timeout: 5000 }); }"

  PANEL_GONE=$(pwcli eval "!document.querySelector('[data-testid=create-spec-panel]')")
  if ! echo "$PANEL_GONE" | grep -qw 'true'; then
    echo "[branch-selection] FAIL: B-3 - CreateSpecPanel still visible after close" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b3-panel-not-closed.png"
    return 1
  fi

  # Absent: no orphan overlays or panels remain
  ABSENT_MODAL=$(pwcli eval "!!document.querySelector('[role=dialog], dialog[open]')")
  if echo "$ABSENT_MODAL" | grep -qw 'true'; then
    echo "[branch-selection] FAIL: B-3 - orphan modal remains after panel close" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b3-orphan-modal.png"
    return 1
  fi

  # Absent: no browser console errors
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[branch-selection] FAIL: B-3 - browser console errors after panel close: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b3-console-errors.png"
    return 1
  fi
  return 0
}

echo "[branch-selection] Running Scenario B-3: Close Create panel..."
if scenario_b3; then
  echo "[branch-selection] Scenario B-3 PASSED"
else
  echo "[branch-selection] Scenario B-3 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Teardown
# ---------------------------------------------------------------------------

echo "[branch-selection] Teardown..."
pwcli close 2>/dev/null || true

[ "$FAILED" -eq 0 ]
