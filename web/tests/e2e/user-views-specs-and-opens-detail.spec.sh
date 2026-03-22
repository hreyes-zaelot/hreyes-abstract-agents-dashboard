#!/usr/bin/env bash
# user-views-specs-and-opens-detail.spec.sh — E2E scenario: authenticated user views specs list and opens detail panel
#
# Covers: web/src/app/(app)/specs/page.tsx web/src/components/organisms/SpecsList/SpecsList.tsx web/src/components/molecules/SpecCard/SpecCard.tsx web/src/components/organisms/SpecDetailPanel/SpecDetailPanel.tsx web/src/components/molecules/SidePanel/SidePanel.tsx api/src/api/spec_routes.py api/src/services/spec_service.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/user-views-specs"
mkdir -p "$SCENARIO_ARTIFACTS"

# Step 1: Register a unique user (self-contained — no dependency on seeded users)
UNIQUE_EMAIL="viewspecs_$(date +%s)@example.com"
pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'View Specs User'); }"
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Step 1b: Create the required space to complete onboarding (new users land on /create-space first)
pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'E2E Test Space'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Step 2: Setup — create a spec so the list is non-empty
pwcli run-code "async page => { await page.click('[data-testid=\"specs-create-button\"]'); await page.waitForSelector('[data-testid=\"create-spec-panel\"]', { timeout: 5000 }); }"
pwcli run-code "async page => { await page.fill('input[name=\"title\"]', 'E2E Setup Spec'); }"
pwcli run-code "async page => { await page.fill('[data-testid=\"create-spec-content\"]', 'Setup spec content for E2E view test.'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-spec-submit\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { state: 'hidden', timeout: 10000 }); await page.waitForSelector('[data-testid=\"spec-card\"]', { timeout: 10000 }); }"

# Step 3: Take initial snapshot
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/specs-list.yaml"

# Step 4: Assert AC1 — page title visible
TITLE=$(pwcli eval "document.querySelector('h1') ? document.querySelector('h1').textContent : ''")
if ! echo "$TITLE" | grep -q '"'; then
  echo "[user-views-specs] FAIL: AC1 — page h1 title not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac1.png"
  pwcli close
  exit 1
fi
echo "[user-views-specs] AC1 PASS: page title = $TITLE"

# Step 5: Assert AC2 — first spec card exists
HAS_CARD=$(pwcli eval "!!document.querySelector('[data-testid=spec-card]')")
if ! echo "$HAS_CARD" | grep -qw 'true'; then
  echo "[user-views-specs] FAIL: AC2 — no spec-card found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac2.png"
  pwcli close
  exit 1
fi
echo "[user-views-specs] AC2 PASS: spec card found"

# Step 6: Assert AC2 — card shows Backlog status text
HAS_BACKLOG=$(pwcli eval "!!document.querySelector('[data-testid=spec-card]')?.textContent?.includes('Backlog')")
if ! echo "$HAS_BACKLOG" | grep -qw 'true'; then
  echo "[user-views-specs] FAIL: AC2 — card does not show Backlog status" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac2-chip.png"
  pwcli close
  exit 1
fi
echo "[user-views-specs] AC2 PASS: Backlog status found in spec card"

# Step 7: Click the first Spec ID link and wait for side panel to open
pwcli run-code "async page => { await page.click('[data-testid=\"spec-card-id\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { timeout: 5000 }); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Step 8: Take panel snapshot
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/detail-panel.yaml"

# Step 9: Assert AC3 — detail side-panel is open
HAS_PANEL=$(pwcli eval "!!document.querySelector('[data-testid=side-panel]')")
if ! echo "$HAS_PANEL" | grep -qw 'true'; then
  echo "[user-views-specs] FAIL: AC3 — side-panel not found after clicking spec ID" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac3.png"
  pwcli close
  exit 1
fi
echo "[user-views-specs] AC3 PASS: detail panel visible"

# Step 10: Assert AC3 — panel header visible (spec data loaded)
HAS_HEADER=$(pwcli eval "!!document.querySelector('[data-testid=spec-detail-header]')")
if ! echo "$HAS_HEADER" | grep -qw 'true'; then
  echo "[user-views-specs] FAIL: AC3 — spec-detail-header not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac3-header.png"
  pwcli close
  exit 1
fi
echo "[user-views-specs] AC3 PASS: panel header visible"

# Step 11: Assert AC4 — spec content visible
HAS_CONTENT=$(pwcli eval "!!document.querySelector('[data-testid=spec-detail-content]')")
if ! echo "$HAS_CONTENT" | grep -qw 'true'; then
  echo "[user-views-specs] FAIL: AC4 — spec-detail-content not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac4.png"
  pwcli close
  exit 1
fi
echo "[user-views-specs] AC4 PASS: spec content visible"

# Step 13: Click the close button and wait for panel to disappear
pwcli run-code "async page => { await page.click('[aria-label=\"Close panel\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { state: 'hidden', timeout: 5000 }); }"

# Step 14: Assert AC6 — side-panel is gone
PANEL_GONE=$(pwcli eval "!document.querySelector('[data-testid=side-panel]')")
if ! echo "$PANEL_GONE" | grep -qw 'true'; then
  echo "[user-views-specs] FAIL: AC6 — side-panel still visible after close" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac6.png"
  pwcli close
  exit 1
fi
echo "[user-views-specs] AC6 PASS: detail panel closed"

# Step 15: Take final screenshot
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/after-close.png"

# Step 16: Close browser
pwcli close

echo "[user-views-specs] All acceptance criteria passed."
