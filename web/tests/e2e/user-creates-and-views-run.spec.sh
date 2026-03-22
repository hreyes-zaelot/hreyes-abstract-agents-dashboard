#!/usr/bin/env bash
# user-creates-and-views-run.spec.sh — E2E scenario: authenticated user creates a run and views it in the detail panel
#
# Covers: web/src/app/(app)/runs/page.tsx web/src/components/organisms/CreateRunPanel/CreateRunPanel.tsx web/src/components/molecules/RunCard/RunCard.tsx web/src/components/organisms/RunDetailPanel/RunDetailPanel.tsx api/src/api/run_routes.py api/src/services/run_service.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/user-creates-and-views-run"
mkdir -p "$SCENARIO_ARTIFACTS"

# Step 1: Register a unique user (self-contained — no dependency on seeded users)
UNIQUE_EMAIL="createrun_$(date +%s)@example.com"
pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'Run Creator'); }"
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Step 1b: Create the required space to complete onboarding (new users land on /create-space first)
pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'E2E Test Space'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Step 2: Setup — create a spec so it can be added to the run
pwcli run-code "async page => { await page.click('[data-testid=\"specs-create-button\"]'); await page.waitForSelector('[data-testid=\"create-spec-panel\"]', { timeout: 5000 }); }"
pwcli run-code "async page => { await page.fill('input[name=\"title\"]', 'E2E Auth Flow Spec'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"markdown-editor-content\"]'); }"
pwcli run-code "async page => { await page.keyboard.type('Spec content for run E2E test.'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-spec-submit\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { state: 'hidden', timeout: 10000 }); }"

# Step 3: Navigate to the Runs page
pwcli run-code "async page => { await page.click('[data-testid=\"nav-button-runs\"]'); await page.waitForSelector('[data-testid=\"runs-page\"]', { timeout: 10000 }); }"

# Step 4: Take initial snapshot
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/runs-empty.yaml"

# Step 5: Assert AC1 — empty state visible
HAS_EMPTY=$(pwcli eval "!!document.querySelector('[data-testid=runs-empty-state]')")
if ! echo "$HAS_EMPTY" | grep -qw 'true'; then
  echo "[user-creates-run] FAIL: AC1 — runs-empty-state not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac1.png"
  pwcli close
  exit 1
fi
echo "[user-creates-run] AC1 PASS: empty state visible"

# Step 6: Open Create Run panel
pwcli run-code "async page => { await page.click('[data-testid=\"runs-create-button\"]'); await page.waitForSelector('[data-testid=\"create-run-panel\"]', { timeout: 5000 }); }"

# Step 7: Fill run name
pwcli run-code "async page => { await page.fill('input[name=\"run-name\"]', 'My E2E Run'); }"

# Step 8: Assert AC2 — available specs panel visible
HAS_SPECS=$(pwcli eval "!!document.querySelector('[data-testid=create-run-available-specs]')")
if ! echo "$HAS_SPECS" | grep -qw 'true'; then
  echo "[user-creates-run] FAIL: AC2 — create-run-available-specs not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac2.png"
  pwcli close
  exit 1
fi
echo "[user-creates-run] AC2 PASS: available specs panel visible"

# Step 9: Add the spec to the run
pwcli run-code "async page => { await page.click('[aria-label=\"Add E2E Auth Flow Spec\"]'); await page.waitForSelector('[data-testid=\"create-run-selected-specs\"]', { timeout: 5000 }); }"

# Step 10: Submit create run form
pwcli run-code "async page => { await page.click('[data-testid=\"create-run-submit\"]'); await page.waitForSelector('[data-testid=\"create-run-panel\"]', { state: 'hidden', timeout: 10000 }); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Step 11: Take post-create snapshot
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/runs-after-create.yaml"

# Step 12: Assert AC3 — run card appears in the list
HAS_CARD=$(pwcli eval "!!document.querySelector('[data-testid=run-card]')")
if ! echo "$HAS_CARD" | grep -qw 'true'; then
  echo "[user-creates-run] FAIL: AC3 — run-card not found after create" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac3.png"
  pwcli close
  exit 1
fi
echo "[user-creates-run] AC3 PASS: run card visible"

# Step 13: Assert AC3 — card shows run name
HAS_NAME=$(pwcli eval "!!document.querySelector('[data-testid=run-card]')?.textContent?.includes('My E2E Run')")
if ! echo "$HAS_NAME" | grep -qw 'true'; then
  echo "[user-creates-run] FAIL: AC3 — run card does not show run name" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac3-name.png"
  pwcli close
  exit 1
fi
echo "[user-creates-run] AC3 PASS: run card shows name"

# Step 14: Assert AC3 — card shows Draft chip
HAS_DRAFT=$(pwcli eval "!!document.querySelector('[data-testid=run-card]')?.textContent?.includes('Draft')")
if ! echo "$HAS_DRAFT" | grep -qw 'true'; then
  echo "[user-creates-run] FAIL: AC3 — run card does not show Draft status" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac3-status.png"
  pwcli close
  exit 1
fi
echo "[user-creates-run] AC3 PASS: run card shows Draft status"

# Step 15: Close log-viewer-modal if open (it renders with display:flex and may block clicks)
pwcli run-code "async page => { const closeBtn = await page.$('[aria-label=\"Close log viewer\"]'); if (closeBtn) { await closeBtn.click({ force: true }); await page.waitForTimeout(300); } }"

# Step 15b: Click the run card to open detail panel (use evaluate to bypass any overlay)
pwcli eval "document.querySelector('[data-testid=run-card]').click()"
pwcli run-code "async page => { await page.waitForSelector('[data-testid=\"run-detail-panel\"]', { timeout: 5000 }); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Step 16: Take detail panel snapshot
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/run-detail.yaml"

# Step 17: Assert AC4 — detail panel is open
HAS_PANEL=$(pwcli eval "!!document.querySelector('[data-testid=run-detail-panel]')")
if ! echo "$HAS_PANEL" | grep -qw 'true'; then
  echo "[user-creates-run] FAIL: AC4 — run-detail-panel not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac4.png"
  pwcli close
  exit 1
fi
echo "[user-creates-run] AC4 PASS: run detail panel visible"

# Step 18: Assert AC4 — spec is listed in detail panel
HAS_SPEC=$(pwcli eval "!!document.querySelector('[data-testid=run-detail-panel]')?.textContent?.includes('E2E Auth Flow Spec')")
if ! echo "$HAS_SPEC" | grep -qw 'true'; then
  echo "[user-creates-run] FAIL: AC4 — spec not visible in run detail panel" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac4-spec.png"
  pwcli close
  exit 1
fi
echo "[user-creates-run] AC4 PASS: spec visible in detail panel"

# Step 19: Close the detail panel
pwcli run-code "async page => { await page.click('[aria-label=\"Close panel\"]'); await page.waitForSelector('[data-testid=\"run-detail-panel\"]', { state: 'hidden', timeout: 5000 }); }"

# Step 20: Assert AC5 — panel closed
PANEL_GONE=$(pwcli eval "!document.querySelector('[data-testid=run-detail-panel]')")
if ! echo "$PANEL_GONE" | grep -qw 'true'; then
  echo "[user-creates-run] FAIL: AC5 — run-detail-panel still visible after close" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac5.png"
  pwcli close
  exit 1
fi
echo "[user-creates-run] AC5 PASS: detail panel closed"

# Step 21: Take final screenshot
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/after-close.png"

# Step 22: Close browser
pwcli close

echo "[user-creates-run] All acceptance criteria passed."
