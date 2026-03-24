#!/usr/bin/env bash
# user-navigates-to-design-system.spec.sh — E2E scenario: User navigates directly to Design System page and verifies all sections
#
# Covers: web/src/app/design-system/page.tsx web/src/app/layout.tsx web/src/components/atoms/Button/Button.tsx web/src/components/atoms/Chip/Chip.tsx web/src/components/atoms/Typography/Display.tsx web/src/components/atoms/Typography/H1.tsx web/src/components/atoms/Typography/H2.tsx web/src/components/atoms/Typography/Body.tsx web/src/components/atoms/Typography/Label.tsx
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/user-navigates-to-design-system"
mkdir -p "$SCENARIO_ARTIFACTS"
FAILED=0

# ---------------------------------------------------------------------------
# Scenario A: Page loads and all sections visible (AC1, AC2, AC3, AC4, AC5)
# ---------------------------------------------------------------------------

scenario_a() {
  pwcli open "${E2E_BASE_URL}/design-system" --browser=chromium
  pwcli_wait_for "document.querySelector('h1')?.textContent" '"Design System"' 10 "Design System h1 rendered"

  # Absent: no orphan modals or panels visible on page load
  ABSENT_MODAL=$(pwcli eval "!!document.querySelector('[role=dialog], [data-testid*=modal], dialog[open], [data-testid=side-panel]')")
  if echo "$ABSENT_MODAL" | grep -qw 'true'; then
    echo "[design-system] FAIL: ABSENT - orphan modal or panel visible on page load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-absent-modal.png"
    return 1
  fi

  # Absent: no stale toast notifications
  ABSENT_TOAST=$(pwcli eval "!!document.querySelector('[data-testid*=toast], [role=status]')")
  if echo "$ABSENT_TOAST" | grep -qw 'true'; then
    echo "[design-system] FAIL: ABSENT - stale toast notification visible on page load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-absent-toast.png"
    return 1
  fi

  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/design-system.yaml"

  # AC1: Reachable at /design-system without authentication
  PATHNAME=$(pwcli eval "window.location.pathname")
  if ! echo "$PATHNAME" | grep -q "/design-system"; then
    echo "[design-system] FAIL: AC1 - expected /design-system, got $PATHNAME" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-ac1.png"
    return 1
  fi

  # AC2: h1 with "Design System"
  DS_HEADING=$(pwcli eval "document.querySelector('h1').textContent")
  if ! echo "$DS_HEADING" | grep -q "Design System"; then
    echo "[design-system] FAIL: AC2 - Design System h1 heading not found (got: $DS_HEADING)" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-ac2.png"
    return 1
  fi

  # AC3: Colors section
  COLORS_HEADING=$(pwcli eval "document.querySelector('[data-testid=\"colors-section\"] h2').textContent")
  if ! echo "$COLORS_HEADING" | grep -q "Colors"; then
    echo "[design-system] FAIL: AC3 - Colors section heading not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-ac3.png"
    return 1
  fi

  # AC4: Typography section with "TYPOGRAPHY" label
  TYPOGRAPHY_CONTENT=$(pwcli eval "document.querySelector('[data-testid=\"typography-section\"]').textContent")
  if ! echo "$TYPOGRAPHY_CONTENT" | grep -q "TYPOGRAPHY"; then
    echo "[design-system] FAIL: AC4 - Typography section 'TYPOGRAPHY' label not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-ac4.png"
    return 1
  fi

  # AC5: Borders section
  BORDERS_HEADING=$(pwcli eval "document.querySelector('[data-testid=\"borders-section\"] h2').textContent")
  if ! echo "$BORDERS_HEADING" | grep -q "Borders"; then
    echo "[design-system] FAIL: AC5 - Borders section heading not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-ac5.png"
    return 1
  fi

  # Absent: no loading spinners remaining after content rendered
  ABSENT_SPINNER=$(pwcli eval "!!document.querySelector('[data-testid*=loading], [aria-label=Loading], [role=progressbar]')")
  if echo "$ABSENT_SPINNER" | grep -qw 'true'; then
    echo "[design-system] FAIL: ABSENT - loading spinner still visible after content rendered" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-absent-spinner.png"
    return 1
  fi

  # Absent: no error banners
  ABSENT_ERROR=$(pwcli eval "!!document.querySelector('[role=alert], .error-banner, [data-testid*=error]')")
  if echo "$ABSENT_ERROR" | grep -qw 'true'; then
    echo "[design-system] FAIL: ABSENT - error banner visible on design system page" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-absent-error.png"
    return 1
  fi

  # Absent: no browser console errors
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[design-system] FAIL: ABSENT - browser console errors detected: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-console-errors.png"
    return 1
  fi
  return 0
}

echo "[design-system] Running Scenario A: Page loads with all sections..."
if scenario_a; then
  echo "[design-system] Scenario A PASSED"
else
  echo "[design-system] Scenario A FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario B: Buttons and Chips sections contain component instances (AC6, AC7)
# ---------------------------------------------------------------------------

scenario_b() {
  # AC6: Buttons section has "Primary Button"
  FIRST_BUTTON=$(pwcli eval "document.querySelector('[data-testid=\"buttons-section\"] button')?.textContent")
  if ! echo "$FIRST_BUTTON" | grep -q "Primary Button"; then
    echo "[design-system] FAIL: AC6 - Primary Button not found in buttons section" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac6.png"
    return 1
  fi

  # AC7: Chips section has "Backlog"
  CHIPS_CONTENT=$(pwcli eval "document.querySelector('[data-testid=\"chips-section\"]').textContent")
  if ! echo "$CHIPS_CONTENT" | grep -q "Backlog"; then
    echo "[design-system] FAIL: AC7 - Backlog chip not found in chips section" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac7.png"
    return 1
  fi
  return 0
}

echo "[design-system] Running Scenario B: Buttons and Chips content..."
if scenario_b; then
  echo "[design-system] Scenario B PASSED"
else
  echo "[design-system] Scenario B FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario C: Typography section renders all sample texts (AC8-AC12)
# ---------------------------------------------------------------------------

scenario_c() {
  TYPOGRAPHY_TEXT=$(pwcli eval "document.querySelector('[data-testid=\"typography-section\"]').textContent")

  # AC8: Display — "SpecRun Platform"
  if ! echo "$TYPOGRAPHY_TEXT" | grep -q "SpecRun Platform"; then
    echo "[design-system] FAIL: AC8 - Display 'SpecRun Platform' not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-ac8.png"
    return 1
  fi

  # AC9: H1 — "Spec Dashboard"
  if ! echo "$TYPOGRAPHY_TEXT" | grep -q "Spec Dashboard"; then
    echo "[design-system] FAIL: AC9 - H1 'Spec Dashboard' not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-ac9.png"
    return 1
  fi

  # AC10: H2 — "Run Dashboard"
  if ! echo "$TYPOGRAPHY_TEXT" | grep -q "Run Dashboard"; then
    echo "[design-system] FAIL: AC10 - H2 'Run Dashboard' not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-ac10.png"
    return 1
  fi

  # AC11: Body — "The quick brown fox"
  if ! echo "$TYPOGRAPHY_TEXT" | grep -q "The quick brown fox"; then
    echo "[design-system] FAIL: AC11 - Body 'The quick brown fox' not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-ac11.png"
    return 1
  fi

  # AC12: Label — "SPEC STATUS"
  if ! echo "$TYPOGRAPHY_TEXT" | grep -q "SPEC STATUS"; then
    echo "[design-system] FAIL: AC12 - Label 'SPEC STATUS' not found" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-ac12.png"
    return 1
  fi
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/design-system-full.png"
  return 0
}

echo "[design-system] Running Scenario C: Typography samples..."
if scenario_c; then
  echo "[design-system] Scenario C PASSED"
else
  echo "[design-system] Scenario C FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Teardown
# ---------------------------------------------------------------------------

echo "[design-system] Teardown..."
pwcli close 2>/dev/null || true

[ "$FAILED" -eq 0 ]
