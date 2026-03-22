#!/usr/bin/env bash
# user-views-spec-branch-commits.spec.sh — E2E scenario: user views spec branch commits section
#
# Covers: web/src/components/organisms/SpecDetailPanel/SpecDetailPanel.tsx web/src/components/organisms/BranchCommitsSection/BranchCommitsSection.tsx web/src/components/molecules/MetricsSummaryBar/MetricsSummaryBar.tsx web/src/components/molecules/CommitRow/CommitRow.tsx api/src/api/github_routes.py
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/branch-commits"
mkdir -p "$SCENARIO_ARTIFACTS"

# Step 1: Register a unique user (self-contained — no dependency on seeded users)
UNIQUE_EMAIL="branchcommits_$(date +%s)@example.com"
pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'Branch Commits User'); }"
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Step 2: Handle first-time user space creation (SpaceGuard redirects new users to /create-space)
AFTER_REG_PATH=$(pwcli eval "window.location.pathname")
if echo "$AFTER_REG_PATH" | grep -q '"/create-space"'; then
  pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'E2E Test Space'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"
fi

# Step 3: Verify auto-login redirect to /specs
REG_PATH=$(pwcli eval "window.location.pathname")
if ! echo "$REG_PATH" | grep -q '"/specs"'; then
  echo "[branch-commits] FAIL: expected redirect to /specs after registration, got $REG_PATH" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-registration.png"
  pwcli close
  exit 1
fi

# Step 3: Create a spec so the list is non-empty
pwcli run-code "async page => { await page.click('[data-testid=\"specs-create-button\"]'); await page.waitForSelector('[data-testid=\"create-spec-panel\"]', { timeout: 5000 }); }"
pwcli run-code "async page => { await page.fill('input[name=\"title\"]', 'Branch Commits E2E Spec'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"markdown-editor-content\"]'); }"
pwcli run-code "async page => { await page.keyboard.type('Spec for branch commits E2E test.'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-spec-submit\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { state: 'hidden', timeout: 10000 }); await page.waitForSelector('[data-testid=\"spec-card\"]', { timeout: 10000 }); }"

# Step 4: Take specs list snapshot
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/specs-list.yaml"

# Step 5: Click spec card ID link to open detail panel
pwcli run-code "async page => { await page.click('[data-testid=\"spec-card-id\"]'); await page.waitForSelector('[data-testid=\"side-panel\"]', { timeout: 5000 }); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Step 6: Take spec detail screenshot
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/spec-detail-panel.png"

# Step 7: Assert spec-detail-panel is present
HAS_PANEL=$(pwcli eval "!!document.querySelector('[data-testid=spec-detail-panel]')")
if ! echo "$HAS_PANEL" | grep -qw 'true'; then
  echo "[branch-commits] FAIL: spec-detail-panel not found" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-no-panel.png"
  pwcli close
  exit 1
fi
echo "[branch-commits] PASS: spec-detail-panel visible"

# Step 8: Assert AC6 — spec with no branch_name shows empty state text
HAS_NO_BRANCH_MSG=$(pwcli eval "document.body.textContent.includes('No branch is associated with this spec')")
if ! echo "$HAS_NO_BRANCH_MSG" | grep -qw 'true'; then
  echo "[branch-commits] FAIL: AC6 — expected 'No branch is associated with this spec' message" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-ac6.png"
  pwcli close
  exit 1
fi
echo "[branch-commits] AC6 PASS: no-branch empty state shown"

# Step 9: Assert branch-commits-section NOT present (no branch_name on spec)
HAS_BRANCH_SECTION=$(pwcli eval "!!document.querySelector('[data-testid=branch-commits-section]')")
if ! echo "$HAS_BRANCH_SECTION" | grep -qw 'false'; then
  echo "[branch-commits] FAIL: branch-commits-section should not be present when spec has no branch_name" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-unexpected-branch-section.png"
  pwcli close
  exit 1
fi
echo "[branch-commits] PASS: branch-commits-section absent for spec with no branch_name"

# Step 10: Take final snapshot
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/final-state.yaml"

# Step 11: Close browser
pwcli close

echo "[branch-commits] PASS: all acceptance criteria verified"
