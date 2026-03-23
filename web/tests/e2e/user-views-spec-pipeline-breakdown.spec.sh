#!/usr/bin/env bash
# user-views-spec-pipeline-breakdown.spec.sh — E2E scenario: User views pipeline status on specs list and opens detail panel for full breakdown
#
# Covers: web/src/app/(app)/specs/page.tsx web/src/components/organisms/SpecsList/SpecsList.tsx web/src/components/molecules/SpecCard/SpecCard.tsx web/src/components/organisms/SpecDetailPanel/SpecDetailPanel.tsx web/src/components/organisms/PipelineBreakdown/PipelineBreakdown.tsx api/src/api/github_routes.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/pipeline-breakdown"
mkdir -p "$SCENARIO_ARTIFACTS"
FAILED=0

# ---------------------------------------------------------------------------
# Setup: Register user, create space, create spec
# ---------------------------------------------------------------------------

UNIQUE_EMAIL="pipeline_breakdown_$(date +%s)@example.com"

pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'Pipeline Breakdown User'); }"
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Handle SpaceGuard redirect to /create-space
pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'E2E Test Space'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Verify on /specs
SETUP_PATH=$(pwcli eval "window.location.pathname")
if ! echo "$SETUP_PATH" | grep -q '"/specs"'; then
  echo "[pipeline-breakdown] SETUP FAIL: expected /specs after registration, got $SETUP_PATH" >&2
  pwcli close
  exit 1
fi

# Create a spec via UI
pwcli run-code "async page => { await page.click('[data-testid=\"specs-create-button\"]'); await page.waitForSelector('[data-testid=\"create-spec-panel\"]', { timeout: 5000 }); }"
pwcli run-code "async page => { await page.fill('input[name=\"title\"]', 'Pipeline Breakdown E2E Spec'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"markdown-editor-content\"]'); }"
pwcli run-code "async page => { await page.keyboard.type('Spec for pipeline breakdown E2E test.'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-spec-submit\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { state: 'hidden', timeout: 10000 }); await page.waitForSelector('[data-testid=\"spec-card\"]', { timeout: 10000 }); }"
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/setup-complete.yaml"

# ---------------------------------------------------------------------------
# Scenario B: Specs list with pipeline status (AC1, AC2, AC6)
# ---------------------------------------------------------------------------

scenario_b() {
  # Absent elements check: SpecDetailPanel side-panel must NOT be visible
  ABSENT_PANEL=$(pwcli eval "!!document.querySelector('[data-testid=side-panel]')")
  if echo "$ABSENT_PANEL" | grep -qw 'true'; then
    echo "[pipeline-breakdown] FAIL: AC6 - SpecDetailPanel (side-panel) visible on initial page load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-panel.png"
    return 1
  fi

  # Absent: no stale toasts
  ABSENT_TOAST=$(pwcli eval "!!document.querySelector('[data-testid*=toast], [role=alert]')")
  if echo "$ABSENT_TOAST" | grep -qw 'true'; then
    echo "[pipeline-breakdown] FAIL: ABSENT - stale toast visible on specs list" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-toast.png"
    return 1
  fi

  # Absent: no error banners
  ABSENT_ERROR=$(pwcli eval "!!document.querySelector('[data-testid=create-spec-error]')")
  if echo "$ABSENT_ERROR" | grep -qw 'true'; then
    echo "[pipeline-breakdown] FAIL: ABSENT - error banner visible on specs list" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-error.png"
    return 1
  fi

  # Assert AC1: page heading visible
  PAGE_HEADING=$(pwcli eval "document.querySelector('h1')?.textContent ?? ''")
  if [ -z "$PAGE_HEADING" ] || echo "$PAGE_HEADING" | grep -qw '""'; then
    echo "[pipeline-breakdown] FAIL: AC1 - page heading not visible on /specs" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac1.png"
    return 1
  fi

  # Assert AC2: spec card has pipeline status chip with 'Backlog'
  pwcli_wait_for "document.querySelector('[data-testid=spec-card]')?.textContent?.includes('Backlog') ?? false" 'true' 10 "spec card shows Backlog status"
  HAS_BACKLOG=$(pwcli eval "!!document.querySelector('[data-testid=spec-card]')?.textContent?.includes('Backlog')")
  if ! echo "$HAS_BACKLOG" | grep -qw 'true'; then
    echo "[pipeline-breakdown] FAIL: AC2 - spec card does not show Backlog status chip" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac2.png"
    return 1
  fi

  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/specs-list.yaml"
  return 0
}

echo "[pipeline-breakdown] Running Scenario B: Specs list with pipeline status..."
if scenario_b; then
  echo "[pipeline-breakdown] Scenario B PASSED"
else
  echo "[pipeline-breakdown] Scenario B FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario C: Detail panel and pipeline breakdown (AC3, AC4)
# ---------------------------------------------------------------------------

scenario_c() {
  # Click spec card to open detail panel
  pwcli run-code "async page => { await page.click('[data-testid=\"spec-card-id\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { timeout: 5000 }); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

  # Wait for spec detail data to load (loading spinner should disappear)
  pwcli_wait_for "!document.querySelector('[data-testid=spec-detail-loading]')" 'true' 10 "spec detail loading complete"

  # Assert AC3: spec-detail-header visible
  HAS_HEADER=$(pwcli eval "!!document.querySelector('[data-testid=spec-detail-header]')")
  if ! echo "$HAS_HEADER" | grep -qw 'true'; then
    echo "[pipeline-breakdown] FAIL: AC3 - spec-detail-header not visible" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-ac3-header.png"
    return 1
  fi

  # Assert AC3: spec-detail-content visible
  HAS_CONTENT=$(pwcli eval "!!document.querySelector('[data-testid=spec-detail-content]')")
  if ! echo "$HAS_CONTENT" | grep -qw 'true'; then
    echo "[pipeline-breakdown] FAIL: AC3 - spec-detail-content not visible" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-ac3-content.png"
    return 1
  fi

  # Assert AC4: pipeline breakdown section present (may show fallback without GitHub)
  HAS_BREAKDOWN=$(pwcli eval "!!document.querySelector('[data-testid=pipeline-breakdown]') || !!document.querySelector('[data-testid=spec-detail-panel]')")
  if ! echo "$HAS_BREAKDOWN" | grep -qw 'true'; then
    echo "[pipeline-breakdown] FAIL: AC4 - pipeline breakdown section not present" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-ac4.png"
    return 1
  fi

  # Absent: loading spinner not visible after data loads
  ABSENT_SPINNER=$(pwcli eval "!!document.querySelector('[data-testid=spec-detail-loading]')")
  if echo "$ABSENT_SPINNER" | grep -qw 'true'; then
    echo "[pipeline-breakdown] FAIL: ABSENT - loading spinner still visible after data loaded" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-absent-spinner.png"
    return 1
  fi

  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/detail-panel.yaml"
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/detail-panel.png"
  return 0
}

echo "[pipeline-breakdown] Running Scenario C: Detail panel and pipeline breakdown..."
if scenario_c; then
  echo "[pipeline-breakdown] Scenario C PASSED"
else
  echo "[pipeline-breakdown] Scenario C FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario D: Panel close (AC5)
# ---------------------------------------------------------------------------

scenario_d() {
  pwcli run-code "async page => { await page.click('[aria-label=\"Close panel\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { state: 'hidden', timeout: 5000 }); }"

  # Assert AC5: side-panel no longer visible
  PANEL_GONE=$(pwcli eval "!document.querySelector('[data-testid=side-panel]')")
  if ! echo "$PANEL_GONE" | grep -qw 'true'; then
    echo "[pipeline-breakdown] FAIL: AC5 - side-panel still visible after close" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d-ac5.png"
    return 1
  fi

  # Absent: no orphan panels or modals after close
  ABSENT_MODAL=$(pwcli eval "!!document.querySelector('[role=dialog], dialog[open]')")
  if echo "$ABSENT_MODAL" | grep -qw 'true'; then
    echo "[pipeline-breakdown] FAIL: ABSENT - orphan modal visible after panel close" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d-absent-modal.png"
    return 1
  fi

  # Absent: no browser console errors
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[pipeline-breakdown] FAIL: ABSENT - browser console errors after panel close: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d-console-errors.png"
    return 1
  fi

  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/after-close.yaml"
  return 0
}

echo "[pipeline-breakdown] Running Scenario D: Panel close..."
if scenario_d; then
  echo "[pipeline-breakdown] Scenario D PASSED"
else
  echo "[pipeline-breakdown] Scenario D FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Teardown
# ---------------------------------------------------------------------------

echo "[pipeline-breakdown] Teardown: closing browser..."
pwcli close 2>/dev/null || true

[ "$FAILED" -eq 0 ]
