#!/usr/bin/env bash
# user-views-spec-branch-commits.spec.sh — E2E scenario: user views spec branch commits section
#
# Covers: web/src/components/organisms/SpecDetailPanel/SpecDetailPanel.tsx web/src/components/organisms/BranchCommitsSection/BranchCommitsSection.tsx web/src/components/molecules/MetricsSummaryBar/MetricsSummaryBar.tsx web/src/components/molecules/CommitRow/CommitRow.tsx api/src/api/github_routes.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/branch-commits"
mkdir -p "$SCENARIO_ARTIFACTS"
FAILED=0

# ---------------------------------------------------------------------------
# Scenario A: Setup — Register user and create spec
# ---------------------------------------------------------------------------

scenario_a() {
  UNIQUE_EMAIL="branchcommits_$(date +%s)@example.com"
  pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
  pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'Branch Commits User'); }"
  pwcli run-code "async page => { await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); }"
  pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

  AFTER_REG_PATH=$(pwcli eval "window.location.pathname")
  if echo "$AFTER_REG_PATH" | grep -q '"/create-space"'; then
    pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'E2E Test Space'); }"
    pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"
  fi

  REG_PATH=$(pwcli eval "window.location.pathname")
  if ! echo "$REG_PATH" | grep -q '"/specs"'; then
    echo "[branch-commits] FAIL: A - expected /specs after registration, got $REG_PATH" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-registration.png"
    return 1
  fi

  pwcli run-code "async page => { await page.click('[data-testid=\"specs-create-button\"]'); await page.waitForSelector('[data-testid=\"create-spec-panel\"]', { timeout: 5000 }); }"
  pwcli run-code "async page => { await page.fill('input[name=\"title\"]', 'Branch Commits E2E Spec'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"markdown-editor-content\"]'); }"
  pwcli run-code "async page => { await page.keyboard.type('Spec for branch commits E2E test.'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"create-spec-submit\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { state: 'hidden', timeout: 10000 }); await page.waitForSelector('[data-testid=\"spec-card\"]', { timeout: 10000 }); }"
  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/specs-list.yaml"
  return 0
}

echo "[branch-commits] Running Scenario A: Setup..."
if scenario_a; then
  echo "[branch-commits] Scenario A PASSED"
else
  echo "[branch-commits] Scenario A FAILED — cannot continue" >&2
  pwcli close 2>/dev/null || true
  exit 1
fi

# ---------------------------------------------------------------------------
# Scenario B: Detail panel structure (AC7, AC9)
# ---------------------------------------------------------------------------

scenario_b() {
  # AC9: SpecDetailPanel (side-panel) NOT visible before clicking any spec
  ABSENT_PANEL=$(pwcli eval "!!document.querySelector('[data-testid=side-panel]')")
  if echo "$ABSENT_PANEL" | grep -qw 'true'; then
    echo "[branch-commits] FAIL: AC9 - side-panel visible before clicking spec card" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac9.png"
    return 1
  fi

  # Absent: no stale toasts or error banners
  ABSENT_TOAST=$(pwcli eval "!!document.querySelector('[data-testid*=toast], [role=alert]')")
  if echo "$ABSENT_TOAST" | grep -qw 'true'; then
    echo "[branch-commits] FAIL: ABSENT - stale toast visible on specs list" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-toast.png"
    return 1
  fi

  pwcli run-code "async page => { await page.click('[data-testid=\"spec-card-id\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { timeout: 5000 }); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

  # Wait for spec detail loading to complete
  pwcli_wait_for "!document.querySelector('[data-testid=spec-detail-loading]')" 'true' 10 "spec detail loaded"

  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/spec-detail-panel.png"

  # AC7: spec-detail-panel present
  HAS_PANEL=$(pwcli eval "!!document.querySelector('[data-testid=spec-detail-panel]')")
  if ! echo "$HAS_PANEL" | grep -qw 'true'; then
    echo "[branch-commits] FAIL: AC7 - spec-detail-panel not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac7-panel.png"
    return 1
  fi

  # AC7: spec-detail-header visible
  HAS_HEADER=$(pwcli eval "!!document.querySelector('[data-testid=spec-detail-header]')")
  if ! echo "$HAS_HEADER" | grep -qw 'true'; then
    echo "[branch-commits] FAIL: AC7 - spec-detail-header not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac7-header.png"
    return 1
  fi

  # AC7: spec-detail-content visible
  HAS_CONTENT=$(pwcli eval "!!document.querySelector('[data-testid=spec-detail-content]')")
  if ! echo "$HAS_CONTENT" | grep -qw 'true'; then
    echo "[branch-commits] FAIL: AC7 - spec-detail-content not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac7-content.png"
    return 1
  fi

  # Absent: loading spinner not visible after data loads
  ABSENT_SPINNER=$(pwcli eval "!!document.querySelector('[data-testid=spec-detail-loading]')")
  if echo "$ABSENT_SPINNER" | grep -qw 'true'; then
    echo "[branch-commits] FAIL: ABSENT - loading spinner still visible after data loaded" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-spinner.png"
    return 1
  fi
  return 0
}

echo "[branch-commits] Running Scenario B: Detail panel structure..."
if scenario_b; then
  echo "[branch-commits] Scenario B PASSED"
else
  echo "[branch-commits] Scenario B FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario C: No branch fallback (AC6, AC8)
# ---------------------------------------------------------------------------

scenario_c() {
  # AC6: "No branch is associated with this spec." text visible
  HAS_NO_BRANCH_MSG=$(pwcli eval "document.body.textContent.includes('No branch is associated with this spec')")
  if ! echo "$HAS_NO_BRANCH_MSG" | grep -qw 'true'; then
    echo "[branch-commits] FAIL: AC6 - expected 'No branch is associated with this spec.' message" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-ac6.png"
    return 1
  fi

  # AC8: branch-commits-section NOT present
  HAS_BRANCH_SECTION=$(pwcli eval "!!document.querySelector('[data-testid=branch-commits-section]')")
  if ! echo "$HAS_BRANCH_SECTION" | grep -qw 'false'; then
    echo "[branch-commits] FAIL: AC8 - branch-commits-section should not be present for spec with no branch_name" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-ac8.png"
    return 1
  fi
  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/no-branch-fallback.yaml"
  return 0
}

echo "[branch-commits] Running Scenario C: No branch fallback..."
if scenario_c; then
  echo "[branch-commits] Scenario C PASSED"
else
  echo "[branch-commits] Scenario C FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario D: Panel close (AC10)
# ---------------------------------------------------------------------------

scenario_d() {
  pwcli run-code "async page => { await page.click('[aria-label=\"Close panel\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { state: 'hidden', timeout: 5000 }); }"

  # AC10: side-panel no longer visible
  PANEL_GONE=$(pwcli eval "!document.querySelector('[data-testid=side-panel]')")
  if ! echo "$PANEL_GONE" | grep -qw 'true'; then
    echo "[branch-commits] FAIL: AC10 - side-panel still visible after close" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d-ac10.png"
    return 1
  fi

  # Absent: no orphan panels or modals after close
  ABSENT_MODAL=$(pwcli eval "!!document.querySelector('[role=dialog], dialog[open]')")
  if echo "$ABSENT_MODAL" | grep -qw 'true'; then
    echo "[branch-commits] FAIL: ABSENT - orphan modal visible after panel close" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d-absent-modal.png"
    return 1
  fi

  # Absent: no browser console errors
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[branch-commits] FAIL: ABSENT - browser console errors after panel close: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d-console-errors.png"
    return 1
  fi

  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/final-state.yaml"
  return 0
}

echo "[branch-commits] Running Scenario D: Panel close..."
if scenario_d; then
  echo "[branch-commits] Scenario D PASSED"
else
  echo "[branch-commits] Scenario D FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Teardown
# ---------------------------------------------------------------------------

echo "[branch-commits] Teardown..."
pwcli close 2>/dev/null || true

[ "$FAILED" -eq 0 ]
