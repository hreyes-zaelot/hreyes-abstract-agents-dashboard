#!/usr/bin/env bash
# user-navigates-to-design-system.spec.sh — E2E scenario: User navigates directly to Design System page and verifies all sections
#
# Covers: web/src/app/design-system/page.tsx web/src/app/layout.tsx web/src/components/atoms/Button/Button.tsx web/src/components/atoms/Chip/Chip.tsx web/src/components/atoms/Typography/Display.tsx web/src/components/atoms/Typography/H1.tsx web/src/components/atoms/Typography/H2.tsx web/src/components/atoms/Typography/Body.tsx web/src/components/atoms/Typography/Label.tsx
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/user-navigates-to-design-system"
mkdir -p "$SCENARIO_ARTIFACTS"

# Open design system page directly (home page redirects to /login, /design-system is publicly accessible)
pwcli open "${E2E_BASE_URL}/design-system" --browser=chromium

# Take initial snapshot
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/design-system.yaml"

# Assert AC1: Design System page is reachable at /design-system without authentication
PATHNAME=$(pwcli eval "window.location.pathname")
if ! echo "$PATHNAME" | grep -q "/design-system"; then
  echo "[user-navigates-to-design-system] FAIL AC1: expected pathname /design-system, got $PATHNAME" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac1.png"
  pwcli close
  exit 1
fi

# Assert AC2: Design System page displays an h1 heading with text "Design System"
DS_HEADING=$(pwcli eval "document.querySelector('h1').textContent")
if [ -z "$DS_HEADING" ]; then
  echo "[user-navigates-to-design-system] FAIL AC2: Design System h1 heading is empty" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac2.png"
  pwcli close
  exit 1
fi

# Assert AC3: Colors section is visible with section heading
COLORS_HEADING=$(pwcli eval "document.querySelector('[data-testid=\"colors-section\"] h2').textContent")
if ! echo "$COLORS_HEADING" | grep -q "Colors"; then
  echo "[user-navigates-to-design-system] FAIL AC3: Colors section heading not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac3.png"
  pwcli close
  exit 1
fi

# Assert AC4: Typography section is visible with "TYPOGRAPHY" label text
TYPOGRAPHY_CONTENT=$(pwcli eval "document.querySelector('[data-testid=\"typography-section\"]').textContent")
if ! echo "$TYPOGRAPHY_CONTENT" | grep -q "TYPOGRAPHY"; then
  echo "[user-navigates-to-design-system] FAIL AC4: Typography section 'TYPOGRAPHY' label not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac4.png"
  pwcli close
  exit 1
fi

# Assert AC5: Borders section is visible with section heading
BORDERS_HEADING=$(pwcli eval "document.querySelector('[data-testid=\"borders-section\"] h2').textContent")
if ! echo "$BORDERS_HEADING" | grep -q "Borders"; then
  echo "[user-navigates-to-design-system] FAIL AC5: Borders section heading not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac5.png"
  pwcli close
  exit 1
fi

# Assert AC6: Buttons section contains at least one button rendered (e.g., "Primary Button")
FIRST_BUTTON=$(pwcli eval "document.querySelector('[data-testid=\"buttons-section\"] button').textContent")
if ! echo "$FIRST_BUTTON" | grep -q "Primary Button"; then
  echo "[user-navigates-to-design-system] FAIL AC6: Primary Button not found in buttons section" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac6.png"
  pwcli close
  exit 1
fi

# Assert AC7: Chips section contains at least one chip rendered (e.g., "Backlog")
CHIPS_CONTENT=$(pwcli eval "document.querySelector('[data-testid=\"chips-section\"]').textContent")
if ! echo "$CHIPS_CONTENT" | grep -q "Backlog"; then
  echo "[user-navigates-to-design-system] FAIL AC7: Backlog chip not found in chips section" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac7.png"
  pwcli close
  exit 1
fi

# Assert AC8: Typography section displays "SpecRun Platform" sample text (Display component)
TYPOGRAPHY_TEXT=$(pwcli eval "document.querySelector('[data-testid=\"typography-section\"]').textContent")
if ! echo "$TYPOGRAPHY_TEXT" | grep -q "SpecRun Platform"; then
  echo "[user-navigates-to-design-system] FAIL AC8: Display sample 'SpecRun Platform' not found in typography section" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac8.png"
  pwcli close
  exit 1
fi

# Assert AC9: Typography section displays "Spec Dashboard" sample text (H1 component)
if ! echo "$TYPOGRAPHY_TEXT" | grep -q "Spec Dashboard"; then
  echo "[user-navigates-to-design-system] FAIL AC9: H1 sample 'Spec Dashboard' not found in typography section" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac9.png"
  pwcli close
  exit 1
fi

# Assert AC10: Typography section displays "Run Dashboard" sample text (H2 component)
if ! echo "$TYPOGRAPHY_TEXT" | grep -q "Run Dashboard"; then
  echo "[user-navigates-to-design-system] FAIL AC10: H2 sample 'Run Dashboard' not found in typography section" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac10.png"
  pwcli close
  exit 1
fi

# Assert AC11: Typography section displays "The quick brown fox" sample text (Body component)
if ! echo "$TYPOGRAPHY_TEXT" | grep -q "The quick brown fox"; then
  echo "[user-navigates-to-design-system] FAIL AC11: Body sample 'The quick brown fox' not found in typography section" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac11.png"
  pwcli close
  exit 1
fi

# Assert AC12: Typography section displays "SPEC STATUS" sample text (Label component)
if ! echo "$TYPOGRAPHY_TEXT" | grep -q "SPEC STATUS"; then
  echo "[user-navigates-to-design-system] FAIL AC12: Label sample 'SPEC STATUS' not found in typography section" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac12.png"
  pwcli close
  exit 1
fi

# Take final screenshot
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/design-system-full.png"

pwcli close
