#!/usr/bin/env bash
# user-navigates-via-sidebar.spec.sh — E2E scenario: Authenticated user navigates between screens via the sidebar and observes active state
#
# Covers: web/src/components/organisms/Sidebar/Sidebar.tsx web/src/components/molecules/NavButton/NavButton.tsx web/src/components/molecules/UserAvatarMenu/UserAvatarMenu.tsx web/src/app/(app)/layout.tsx
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/user-navigates-sidebar"
mkdir -p "$SCENARIO_ARTIFACTS"

# Step 1: Open /summary
pwcli open "$E2E_BASE_URL/summary" --browser=chromium

# Step 2: Take initial snapshot
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/initial-summary.yaml"

# AC1: Sidebar visible with all 5 nav buttons
SIDEBAR_CHECK=$(pwcli eval "!!document.querySelector('[data-testid=sidebar]') && !!document.querySelector('[data-testid=nav-button-summary]') && !!document.querySelector('[data-testid=nav-button-specs]') && !!document.querySelector('[data-testid=nav-button-runs]') && !!document.querySelector('[data-testid=nav-button-board]') && !!document.querySelector('[data-testid=nav-button-space]')")
if [ "$SIDEBAR_CHECK" != "true" ]; then
  echo "[user-navigates-sidebar] FAIL: AC1 - Sidebar or nav buttons missing" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac1.png"
  pwcli close
  exit 1
fi

# AC2: Summary button is in active state
SUMMARY_ACTIVE=$(pwcli eval "document.querySelector('[data-testid=nav-button-summary]').closest('a').getAttribute('data-active')")
if [ -z "$SUMMARY_ACTIVE" ]; then
  echo "[user-navigates-sidebar] FAIL: AC2 - Summary button is not active" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac2.png"
  pwcli close
  exit 1
fi

# Step 5: Click the Specs nav button
pwcli eval "document.querySelector('[data-testid=nav-button-specs]').click()"

# AC3a: URL changed to /specs
PATHNAME=$(pwcli eval "window.location.pathname")
if [ "$PATHNAME" != "/specs" ]; then
  echo "[user-navigates-sidebar] FAIL: AC3 - URL did not change to /specs (got: $PATHNAME)" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac3-url.png"
  pwcli close
  exit 1
fi

# AC3b: Specs button is now active
SPECS_ACTIVE=$(pwcli eval "document.querySelector('[data-testid=nav-button-specs]').closest('a').getAttribute('data-active')")
if [ -z "$SPECS_ACTIVE" ]; then
  echo "[user-navigates-sidebar] FAIL: AC3 - Specs button is not active after navigation" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac3-active.png"
  pwcli close
  exit 1
fi

# Step 8: Take navigation snapshot
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/after-specs-nav.yaml"

# AC4: User avatar is visible with initials
AVATAR_TEXT=$(pwcli eval "document.querySelector('[data-testid=user-avatar]').textContent")
if [ -z "$AVATAR_TEXT" ]; then
  echo "[user-navigates-sidebar] FAIL: AC4 - User avatar not visible or has no initials" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac4.png"
  pwcli close
  exit 1
fi

# Step 10: Click the avatar to open menu
pwcli eval "document.querySelector('[data-testid=user-avatar]').click()"

# AC5: Menu shows Profile and Logout
MENU_CHECK=$(pwcli eval "!!document.querySelector('[data-testid=avatar-menu]') && document.querySelector('[data-testid=avatar-menu]').textContent.includes('Profile') && document.querySelector('[data-testid=avatar-menu]').textContent.includes('Logout')")
if [ "$MENU_CHECK" != "true" ]; then
  echo "[user-navigates-sidebar] FAIL: AC5 - Avatar menu missing or does not contain Profile/Logout" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac5.png"
  pwcli close
  exit 1
fi

# AC6: Click outside the menu to close it
pwcli eval "document.body.click()"

MENU_CLOSED=$(pwcli eval "!document.querySelector('[data-testid=avatar-menu]')")
if [ "$MENU_CLOSED" != "true" ]; then
  echo "[user-navigates-sidebar] FAIL: AC6 - Avatar menu did not close after clicking outside" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac6.png"
  pwcli close
  exit 1
fi

# Step 14: Take final screenshot
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/final-state.png"

# Step 15: Close browser
pwcli close

echo "[user-navigates-sidebar] PASS: All acceptance criteria met"
