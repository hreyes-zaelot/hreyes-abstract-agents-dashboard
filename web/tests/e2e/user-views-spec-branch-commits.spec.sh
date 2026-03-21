#!/bin/bash
# E2E Scenario: User views spec branch commits with pipeline metrics
# Covers: SpecDetailPanel, BranchCommitsSection, MetricsSummaryBar, CommitRow
# Actor: Authenticated user with GitHub connected and a repository selected

set -e

E2E_BASE_URL="${E2E_BASE_URL:-http://localhost:3000}"
E2E_ARTIFACTS_DIR="${E2E_ARTIFACTS_DIR:-/tmp/e2e-artifacts}"
PWCLI="${PWCLI:-pwcli}"

mkdir -p "$E2E_ARTIFACTS_DIR/branch-commits"

# Step 1: Generate a unique test email
UNIQUE_EMAIL="branch_commits_test_$(date +%s)@example.com"

# Step 2: Open registration page
$PWCLI open "$E2E_BASE_URL/create-user"

# Step 3: Fill registration form
$PWCLI run-code "async page => {
  await page.fill('input[name=\"name\"]', 'Branch Commits Test User');
  await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL');
  await page.fill('input[name=\"password\"]', 'ValidPassword123');
}"

# Step 4: Submit registration and wait for auto-login redirect
$PWCLI run-code "async page => {
  await page.click('[data-testid=\"create-user-submit-button\"]');
  await page.waitForLoadState('networkidle', { timeout: 10000 });
}"

# Step 5: Assert registration succeeded — redirected to /specs
PATHNAME=$($PWCLI eval "window.location.pathname")
if [[ "$PATHNAME" != *"/specs"* ]]; then
  echo "ERROR: Expected redirect to /specs, got: $PATHNAME"
  exit 1
fi

# Step 6: Take post-registration snapshot
$PWCLI screenshot "$E2E_ARTIFACTS_DIR/branch-commits/post-registration.png"

# Step 7: Wait for specs list to load
$PWCLI run-code "async page => {
  await page.waitForSelector('[data-testid=specs-list]', { timeout: 10000 });
}"

# Step 8: Click first spec card to open detail panel
$PWCLI run-code "async page => {
  const card = await page.waitForSelector('[data-testid=spec-card]', { timeout: 5000 });
  await card.click();
}"

# Step 9: Wait for spec detail panel to appear
$PWCLI run-code "async page => {
  await page.waitForSelector('[data-testid=spec-detail-panel]', { timeout: 10000 });
}"

# Step 10: Take spec detail snapshot
$PWCLI screenshot "$E2E_ARTIFACTS_DIR/branch-commits/spec-detail-panel.png"

# Step 11: Assert AC1 — Branch Commits section is present
HAS_BRANCH_COMMITS=$($PWCLI eval "!!document.querySelector('[data-testid=branch-commits-section]')")
if [[ "$HAS_BRANCH_COMMITS" != "true" ]]; then
  echo "ERROR: AC1 failed — branch-commits-section not found in DOM"
  exit 1
fi

# Step 12: Wait for branch commits to load (metrics bar appears)
$PWCLI run-code "async page => {
  await page.waitForSelector('[data-testid=metrics-summary-bar]', { timeout: 10000 });
}"

# Step 13: Assert AC2 — MetricsSummaryBar is visible with metric labels
METRICS_TEXT=$($PWCLI eval "document.querySelector('[data-testid=metrics-summary-bar]').textContent")
if [[ "$METRICS_TEXT" != *"Files Added"* ]]; then
  echo "ERROR: AC2 failed — 'Files Added' not found in metrics bar. Got: $METRICS_TEXT"
  exit 1
fi

# Step 14: Assert AC3 — Commit rows are rendered
COMMIT_ROW_COUNT=$($PWCLI eval "document.querySelectorAll('[data-testid=commit-row]').length > 0")
if [[ "$COMMIT_ROW_COUNT" != "true" ]]; then
  echo "ERROR: AC3 failed — no commit rows found in DOM"
  exit 1
fi

# Step 15: Take metrics bar snapshot
$PWCLI screenshot "$E2E_ARTIFACTS_DIR/branch-commits/metrics-summary-bar.png"

# Step 16: Click first pipeline commit row to expand
$PWCLI run-code "async page => {
  const row = await page.waitForSelector('[data-testid=commit-row]', { timeout: 5000 });
  await row.click();
}"

# Step 17: Assert AC4 — Detail card is visible after click
HAS_DETAIL=$($PWCLI eval "!!document.querySelector('[data-testid=commit-row-detail]')")
if [[ "$HAS_DETAIL" != "true" ]]; then
  echo "ERROR: AC4 failed — commit-row-detail not found after click"
  exit 1
fi

# Step 18: Take expanded commit snapshot
$PWCLI screenshot "$E2E_ARTIFACTS_DIR/branch-commits/expanded-commit.png"

# Step 19: Click same row again to collapse
$PWCLI run-code "async page => {
  const row = await page.waitForSelector('[data-testid=commit-row]', { timeout: 5000 });
  await row.click();
}"

# Step 20: Assert detail card is hidden after collapse
HAS_DETAIL_AFTER=$($PWCLI eval "!document.querySelector('[data-testid=commit-row-detail]')")
if [[ "$HAS_DETAIL_AFTER" != "true" ]]; then
  echo "ERROR: Detail card should be hidden after second click"
  exit 1
fi

# Step 21: Take final snapshot
$PWCLI screenshot "$E2E_ARTIFACTS_DIR/branch-commits/final-state.png"

# Step 22: Close the browser
$PWCLI close

echo "E2E scenario: user-views-spec-branch-commits PASSED"
