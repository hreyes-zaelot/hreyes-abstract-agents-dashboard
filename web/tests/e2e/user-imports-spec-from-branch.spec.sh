#!/usr/bin/env bash
# user-imports-spec-from-branch.spec.sh — E2E scenario: user imports a spec from an existing GitHub branch
#
# Note: Full branch import (From Branch mode) requires GitHub OAuth which is not available in the
# E2E environment. Scenarios A and B are covered by unit tests. Only Scenario C is E2E testable.
#
# Covers: web/src/app/(app)/specs/page.tsx web/src/components/organisms/CreateSpecPanel/CreateSpecPanel.tsx web/src/hooks/queries/useSpecBranchFile.ts web/src/hooks/queries/useBranches.ts api/src/api/github_routes.py api/src/api/spec_routes.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/import-spec-from-branch"
mkdir -p "$SCENARIO_ARTIFACTS"
FAILED=0

# ---------------------------------------------------------------------------
# Setup: Register user, create space, arrive at /specs
# ---------------------------------------------------------------------------

UNIQUE_EMAIL="importbranch_$(date +%s)@example.com"

pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'Import Branch User'); }"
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
  echo "[import-spec-from-branch] SETUP FAIL: expected /specs after setup, got $SETUP_PATH" >&2
  pwcli close
  exit 1
fi

# ---------------------------------------------------------------------------
# Scenario C-1: CreateSpecPanel not visible on initial page load (AC11)
# ---------------------------------------------------------------------------

scenario_c1() {
  # AC11: CreateSpecPanel must NOT be visible before user clicks create button
  PANEL_VISIBLE=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-panel]')")
  if echo "$PANEL_VISIBLE" | grep -qw 'true'; then
    echo "[import-spec-from-branch] FAIL: AC11 - CreateSpecPanel visible on initial page load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c1-ac11.png"
    return 1
  fi

  # Absent: no orphan modals or stale toasts
  ABSENT_MODAL=$(pwcli eval "!!document.querySelector('[role=dialog], dialog[open]')")
  if echo "$ABSENT_MODAL" | grep -qw 'true'; then
    echo "[import-spec-from-branch] FAIL: ABSENT - orphan modal on /specs page" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c1-absent-modal.png"
    return 1
  fi

  ABSENT_SPINNER=$(pwcli eval "!!document.querySelector('[data-testid*=loading], [aria-label=Loading], [role=progressbar]')")
  if echo "$ABSENT_SPINNER" | grep -qw 'true'; then
    echo "[import-spec-from-branch] FAIL: ABSENT - loading spinner visible on /specs" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c1-absent-spinner.png"
    return 1
  fi

  # Absent: no error banners
  ABSENT_ERROR=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-error]')")
  if echo "$ABSENT_ERROR" | grep -qw 'true'; then
    echo "[import-spec-from-branch] FAIL: ABSENT - error banner visible on /specs" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c1-absent-error.png"
    return 1
  fi

  # Absent: no browser console errors
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[import-spec-from-branch] FAIL: ABSENT - browser console errors on initial load: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c1-console-errors.png"
    return 1
  fi
  return 0
}

echo "[import-spec-from-branch] Running Scenario C-1: CreateSpecPanel not visible initially..."
if scenario_c1; then
  echo "[import-spec-from-branch] Scenario C-1 PASSED"
else
  echo "[import-spec-from-branch] Scenario C-1 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario C-2: Open Create panel without GitHub — no mode selector (AC10)
# ---------------------------------------------------------------------------

scenario_c2() {
  pwcli run-code "async page => { await page.click('[data-testid=\"specs-create-button\"]'); await page.waitForSelector('[data-testid=\"create-spec-panel\"]', { timeout: 5000 }); }"
  pwcli_wait_for "!!document.querySelector('[data-testid=create-spec-panel]')" 'true' 5 "CreateSpecPanel visible"

  # AC10: Mode selector NOT visible (no GitHub connected)
  HAS_MODE_SELECTOR=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-mode-selector]')")
  if ! echo "$HAS_MODE_SELECTOR" | grep -qw 'false'; then
    echo "[import-spec-from-branch] FAIL: AC10 - mode selector should NOT be visible when GitHub not connected" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c2-ac10.png"
    return 1
  fi

  # From Scratch fields visible: title input
  HAS_TITLE=$(pwcli eval "!!document.querySelector('[data-testid=input-field-title]')")
  if ! echo "$HAS_TITLE" | grep -qw 'true'; then
    echo "[import-spec-from-branch] FAIL: AC10 - title input not found (From Scratch fields should be visible)" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c2-no-title.png"
    return 1
  fi

  # Markdown editor visible
  HAS_EDITOR=$(pwcli eval "!!document.querySelector('[data-testid=markdown-editor-content]')")
  if ! echo "$HAS_EDITOR" | grep -qw 'true'; then
    echo "[import-spec-from-branch] FAIL: AC10 - markdown editor not found (From Scratch fields should be visible)" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c2-no-editor.png"
    return 1
  fi
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/no-github-fallback.png"
  return 0
}

echo "[import-spec-from-branch] Running Scenario C-2: Open Create panel without GitHub..."
if scenario_c2; then
  echo "[import-spec-from-branch] Scenario C-2 PASSED"
else
  echo "[import-spec-from-branch] Scenario C-2 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario C-3: Close Create panel and verify it disappears
# ---------------------------------------------------------------------------

scenario_c3() {
  pwcli run-code "async page => { await page.click('[aria-label=\"Close panel\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { state: 'hidden', timeout: 5000 }); }"

  pwcli_wait_for "!document.querySelector('[data-testid=create-spec-panel]')" 'true' 5 "CreateSpecPanel closed"

  PANEL_GONE=$(pwcli eval "!document.querySelector('[data-testid=create-spec-panel]')")
  if ! echo "$PANEL_GONE" | grep -qw 'true'; then
    echo "[import-spec-from-branch] FAIL: C-3 - CreateSpecPanel still visible after close" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c3-panel-not-closed.png"
    return 1
  fi

  # Absent: no orphan overlays remain
  ABSENT_MODAL=$(pwcli eval "!!document.querySelector('[role=dialog], dialog[open]')")
  if echo "$ABSENT_MODAL" | grep -qw 'true'; then
    echo "[import-spec-from-branch] FAIL: C-3 - orphan modal remains after panel close" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c3-orphan-modal.png"
    return 1
  fi

  # Absent: no browser console errors
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[import-spec-from-branch] FAIL: C-3 - browser console errors after panel close: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c3-console-errors.png"
    return 1
  fi
  return 0
}

echo "[import-spec-from-branch] Running Scenario C-3: Close Create panel..."
if scenario_c3; then
  echo "[import-spec-from-branch] Scenario C-3 PASSED"
else
  echo "[import-spec-from-branch] Scenario C-3 FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Teardown
# ---------------------------------------------------------------------------

echo "[import-spec-from-branch] Teardown..."
pwcli close 2>/dev/null || true

[ "$FAILED" -eq 0 ]
