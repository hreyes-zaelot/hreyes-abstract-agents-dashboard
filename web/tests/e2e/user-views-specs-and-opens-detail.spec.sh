#!/usr/bin/env bash
# user-views-specs-and-opens-detail.spec.sh — E2E scenario: authenticated user views specs list and opens detail panel
#
# Covers: web/src/app/(app)/specs/page.tsx web/src/components/organisms/SpecsList/SpecsList.tsx web/src/components/molecules/SpecCard/SpecCard.tsx web/src/components/organisms/SpecDetailPanel/SpecDetailPanel.tsx web/src/components/molecules/SidePanel/SidePanel.tsx api/src/api/spec_routes.py api/src/services/spec_service.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/user-views-specs"
mkdir -p "$SCENARIO_ARTIFACTS"

# Step 1: Open specs page
pwcli open "$E2E_BASE_URL/specs" --browser=chromium

# Step 2: Take initial snapshot
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/specs-list.yaml"

# Step 3: Assert AC1 — page title visible
TITLE=$(pwcli eval "document.querySelector('h1') ? document.querySelector('h1').textContent : ''")
if [ -z "$TITLE" ]; then
  echo "[user-views-specs] FAIL: AC1 — page h1 title not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac1.png"
  pwcli close
  exit 1
fi
echo "[user-views-specs] AC1 PASS: page title = $TITLE"

# Step 4: Assert AC2 — first spec card exists
HAS_CARD=$(pwcli eval "!!document.querySelector('[data-testid=spec-card]')")
if [ "$HAS_CARD" != "true" ]; then
  echo "[user-views-specs] FAIL: AC2 — no spec-card found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac2.png"
  pwcli close
  exit 1
fi
echo "[user-views-specs] AC2 PASS: spec card found"

# Step 5: Assert AC2 — card shows pipeline status chip
HAS_CHIP=$(pwcli eval "!!document.querySelector('[data-testid=spec-card] [data-testid=chip]')")
if [ "$HAS_CHIP" != "true" ]; then
  echo "[user-views-specs] FAIL: AC2 — no chip in spec-card" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac2-chip.png"
  pwcli close
  exit 1
fi
echo "[user-views-specs] AC2 PASS: pipeline status chip found"

# Step 6: Click the first Spec ID link
pwcli click "[data-testid=spec-card-id]"

# Step 7: Take panel snapshot
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/detail-panel.yaml"

# Step 8: Assert AC3 — detail panel visible
HAS_PANEL=$(pwcli eval "!!document.querySelector('[data-testid=spec-detail-panel]')")
if [ "$HAS_PANEL" != "true" ]; then
  echo "[user-views-specs] FAIL: AC3 — spec-detail-panel not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac3.png"
  pwcli close
  exit 1
fi
echo "[user-views-specs] AC3 PASS: detail panel visible"

# Step 9: Assert AC3 — panel header visible
HAS_HEADER=$(pwcli eval "!!document.querySelector('[data-testid=spec-detail-header]')")
if [ "$HAS_HEADER" != "true" ]; then
  echo "[user-views-specs] FAIL: AC3 — spec-detail-header not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac3-header.png"
  pwcli close
  exit 1
fi
echo "[user-views-specs] AC3 PASS: panel header visible"

# Step 10: Assert AC4 — spec content visible
HAS_CONTENT=$(pwcli eval "!!document.querySelector('[data-testid=spec-detail-content]')")
if [ "$HAS_CONTENT" != "true" ]; then
  echo "[user-views-specs] FAIL: AC4 — spec-detail-content not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac4.png"
  pwcli close
  exit 1
fi
echo "[user-views-specs] AC4 PASS: spec content visible"

# Step 11: Assert AC5 — pipeline section visible
HAS_PIPELINE=$(pwcli eval "!!document.querySelector('[data-testid=spec-detail-pipeline]')")
if [ "$HAS_PIPELINE" != "true" ]; then
  echo "[user-views-specs] FAIL: AC5 — spec-detail-pipeline not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac5.png"
  pwcli close
  exit 1
fi
echo "[user-views-specs] AC5 PASS: pipeline section visible"

# Step 12: Click the close button
pwcli click "[aria-label='Close panel']"

# Step 13: Assert AC6 — detail panel is gone
PANEL_GONE=$(pwcli eval "!document.querySelector('[data-testid=side-panel]')")
if [ "$PANEL_GONE" != "true" ]; then
  echo "[user-views-specs] FAIL: AC6 — side-panel still visible after close" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac6.png"
  pwcli close
  exit 1
fi
echo "[user-views-specs] AC6 PASS: detail panel closed"

# Step 14: Take final screenshot
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/after-close.png"

# Step 15: Close browser
pwcli close

echo "[user-views-specs] All acceptance criteria passed."
