#!/usr/bin/env bash
# user-navigates-to-design-system.spec.sh — E2E scenario: User navigates from home page to Design System page
#
# Covers: src/app/page.tsx src/app/design-system/page.tsx src/app/layout.tsx src/components/atoms/Button/Button.tsx src/components/atoms/Chip/Chip.tsx
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/user-navigates-to-design-system"
mkdir -p "$SCENARIO_ARTIFACTS"

# Open home page
pwcli open "${E2E_BASE_URL}/" --browser=chromium

# Take initial snapshot
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/home.yaml"

# Assert AC1: welcome heading is visible
HEADING=$(pwcli eval "document.querySelector('h1').textContent")
if [ -z "$HEADING" ]; then
  echo "[user-navigates-to-design-system] FAIL: welcome heading is empty" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac1.png"
  pwcli close
  exit 1
fi

# Assert AC2: link to design system exists
DS_LINK=$(pwcli eval "!!document.querySelector('a[href=\"/design-system\"]')")
if ! echo "$DS_LINK" | grep -q "true"; then
  echo "[user-navigates-to-design-system] FAIL: link to /design-system not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac2.png"
  pwcli close
  exit 1
fi

# Click the link to /design-system
pwcli run-code "async page => { await page.click('a[href=\"/design-system\"]'); }"

# Assert AC3: URL changed to /design-system
PATHNAME=$(pwcli eval "window.location.pathname")
if ! echo "$PATHNAME" | grep -q "/design-system"; then
  echo "[user-navigates-to-design-system] FAIL: expected pathname /design-system, got $PATHNAME" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac3.png"
  pwcli close
  exit 1
fi

# Take arrival snapshot
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/design-system.yaml"

# Assert AC4: Design System heading is visible
DS_HEADING=$(pwcli eval "document.querySelector('h1').textContent")
if [ -z "$DS_HEADING" ]; then
  echo "[user-navigates-to-design-system] FAIL: Design System heading is empty" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac4.png"
  pwcli close
  exit 1
fi

# Assert AC5: Colors section heading is visible
COLORS_HEADING=$(pwcli eval "document.querySelector('[data-testid=\"colors-section\"] h2').textContent")
if ! echo "$COLORS_HEADING" | grep -q "Colors"; then
  echo "[user-navigates-to-design-system] FAIL: Colors section heading not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac5.png"
  pwcli close
  exit 1
fi

# Assert AC6: Typography section heading is visible
TYPOGRAPHY_HEADING=$(pwcli eval "document.querySelector('[data-testid=\"typography-section\"] h2').textContent")
if ! echo "$TYPOGRAPHY_HEADING" | grep -q "Typography"; then
  echo "[user-navigates-to-design-system] FAIL: Typography section heading not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac6.png"
  pwcli close
  exit 1
fi

# Assert AC7: Borders section heading is visible
BORDERS_HEADING=$(pwcli eval "document.querySelector('[data-testid=\"borders-section\"] h2').textContent")
if ! echo "$BORDERS_HEADING" | grep -q "Borders"; then
  echo "[user-navigates-to-design-system] FAIL: Borders section heading not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac7.png"
  pwcli close
  exit 1
fi

# Assert AC8: Buttons section contains at least one button
FIRST_BUTTON=$(pwcli eval "document.querySelector('[data-testid=\"buttons-section\"] button').textContent")
if ! echo "$FIRST_BUTTON" | grep -q "Primary Button"; then
  echo "[user-navigates-to-design-system] FAIL: Primary Button not found in buttons section" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac8.png"
  pwcli close
  exit 1
fi

# Assert AC9: Chips section contains at least one chip
CHIPS_CONTENT=$(pwcli eval "document.querySelector('[data-testid=\"chips-section\"]').textContent")
if ! echo "$CHIPS_CONTENT" | grep -q "Backlog"; then
  echo "[user-navigates-to-design-system] FAIL: Backlog chip not found in chips section" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac9.png"
  pwcli close
  exit 1
fi

# Take final screenshot
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/design-system-full.png"

pwcli close
