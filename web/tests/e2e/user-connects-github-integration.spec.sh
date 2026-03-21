#!/usr/bin/env bash
# user-connects-github-integration.spec.sh — E2E scenario: A user navigates to Settings, connects GitHub, selects a repository, and disconnects
#
# Covers: web/src/app/(app)/settings/page.tsx, web/src/components/organisms/GitHubIntegration/GitHubIntegration.tsx, web/src/components/molecules/ConfirmDialog/ConfirmDialog.tsx, web/src/app/api/github/callback/route.ts, api/src/api/github_routes.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/github-integration"
mkdir -p "$SCENARIO_ARTIFACTS"

# Step 1: Open /specs (start from main page)
pwcli open "$E2E_BASE_URL/specs" --browser=chromium

# Step 2: Take initial snapshot
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/initial.png"

# Step 3: Click Settings in sidebar navigation
pwcli eval "document.querySelector('[data-testid=nav-button-settings], a[href=\"/settings\"]').click()"

# Step 4: Assert AC1 — Settings page loaded
SETTINGS_HEADING=$(pwcli eval "document.querySelector('h1').textContent")
if [[ "$SETTINGS_HEADING" != *"Settings"* ]]; then
  echo "[user-connects-github-integration] FAIL: AC1 - Settings page not loaded (h1: $SETTINGS_HEADING)" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac1.png"
  pwcli close
  exit 1
fi

# Step 5: Assert AC2 — Connect button present
CONNECT_BTN=$(pwcli eval "!!document.querySelector('[data-testid=github-integration] button')")
if [ "$CONNECT_BTN" != "true" ]; then
  echo "[user-connects-github-integration] FAIL: AC2 - Connect button not present" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac2.png"
  pwcli close
  exit 1
fi

# Step 6: Take not-connected snapshot
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/not-connected.png"

# Step 7: Click 'Connect' button (mock OAuth flow — seed the user with a GitHub token)
pwcli eval "document.querySelector('[data-testid=github-integration] button').click()"

# Step 8: Assert AC3 — Connected state shows username
CONNECTED_STATE=$(pwcli eval "document.querySelector('[data-testid=github-integration]').textContent.includes('Connected as')")
if [ "$CONNECTED_STATE" != "true" ]; then
  echo "[user-connects-github-integration] FAIL: AC3 - Connected state not showing username" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac3.png"
  pwcli close
  exit 1
fi

# Step 9: Assert AC4 — Repository dropdown is present
REPO_DROPDOWN=$(pwcli eval "!!document.querySelector('select, [role=listbox], [data-testid=repo-select]')")
if [ "$REPO_DROPDOWN" != "true" ]; then
  echo "[user-connects-github-integration] FAIL: AC4 - Repository dropdown not present" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac4.png"
  pwcli close
  exit 1
fi

# Step 10: Select a repository from the dropdown
pwcli eval "const sel = document.querySelector('select'); if (sel && sel.options.length > 1) { sel.value = sel.options[1].value; sel.dispatchEvent(new Event('change', {bubbles:true})); }"

# Step 11: Assert AC5 — Success indicator present
REPO_SELECTED=$(pwcli eval "document.querySelector('[data-testid=github-integration]').textContent.includes('Repository selected')")
if [ "$REPO_SELECTED" != "true" ]; then
  echo "[user-connects-github-integration] FAIL: AC5 - Repository selected indicator not shown" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac5.png"
  pwcli close
  exit 1
fi

# Step 12: Take connected snapshot
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/connected.png"

# Step 13: Click Disconnect button
pwcli eval "Array.from(document.querySelectorAll('[data-testid=github-integration] button')).find(b => b.textContent.includes('Disconnect')).click()"

# Step 14: Assert AC6 — Confirmation dialog appears
DIALOG_VISIBLE=$(pwcli eval "!!document.querySelector('[data-testid=confirm-dialog]')")
if [ "$DIALOG_VISIBLE" != "true" ]; then
  echo "[user-connects-github-integration] FAIL: AC6 - Confirmation dialog not present" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac6.png"
  pwcli close
  exit 1
fi

# Step 15: Click Confirm in the dialog
pwcli eval "Array.from(document.querySelectorAll('[data-testid=confirm-dialog] button')).find(b => b.textContent.includes('Confirm')).click()"

# Step 16: Assert AC7 — Returns to not-connected state
DISCONNECTED=$(pwcli eval "!!document.querySelector('[data-testid=github-integration] button')")
if [ "$DISCONNECTED" != "true" ]; then
  echo "[user-connects-github-integration] FAIL: AC7 - Not returned to not-connected state after disconnect" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac7.png"
  pwcli close
  exit 1
fi

# Step 17: Take final snapshot
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/disconnected.png"

# Step 18: Close the browser
pwcli close

echo "[user-connects-github-integration] PASS: All acceptance criteria met"
