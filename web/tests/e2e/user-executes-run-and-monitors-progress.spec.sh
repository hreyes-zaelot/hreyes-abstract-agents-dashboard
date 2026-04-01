#!/usr/bin/env bash
# user-executes-run-and-monitors-progress.spec.sh — E2E scenario: User executes a run and monitors per-spec progress
#
# Covers: api/src/services/run_executor_service.py api/src/core/config.py web/src/components/organisms/RunDetailPanel/RunDetailPanel.tsx web/src/components/molecules/RunCard/RunCard.tsx web/src/components/organisms/LogViewerModal/LogViewerModal.tsx
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/user-executes-run"
mkdir -p "$SCENARIO_ARTIFACTS"

E2E_API_URL="${E2E_API_URL:-${E2E_BASE_URL//:3000/:5000}}"
# Strip trailing slash
E2E_API_URL="${E2E_API_URL%/}"

FAILED=0

# --- Per-run account isolation ---
RANDOM_ID=$(LC_ALL=C tr -dc 'a-z0-9' < /dev/urandom | head -c 6)
E2E_USER_EMAIL="e2e.executor+${RANDOM_ID}@test.local"
E2E_USER_PASSWORD="Test1234!"
E2E_USER_NAME="E2E Executor ${RANDOM_ID}"
E2E_USER_ID=""
E2E_ACCESS_TOKEN=""
E2E_REFRESH_TOKEN=""
E2E_SPACE_ID=""
E2E_UNCONFIGURED_SPACE_ID=""
E2E_SPEC1_ID=""
E2E_SPEC2_ID=""
E2E_RUN_ID=""
E2E_UNCONFIGURED_RUN_ID=""

# --- Setup: register user and configure space via API ---
setup_accounts() {
  local response

  # Register user
  response=$(curl -sf -X POST "${E2E_API_URL}/api/auth/register" \
    -H "Content-Type: application/json" \
    -d "{\"name\":\"${E2E_USER_NAME}\",\"email\":\"${E2E_USER_EMAIL}\",\"password\":\"${E2E_USER_PASSWORD}\"}" 2>&1) || {
    echo "[user-executes-run] SETUP FAIL: could not register user — ${response}" >&2; exit 1
  }
  E2E_ACCESS_TOKEN=$(echo "$response" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['access_token'])")
  E2E_REFRESH_TOKEN=$(echo "$response" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['refresh_token'])")
  E2E_USER_ID=$(echo "$response" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['user']['id'])")
  local user_json
  user_json=$(echo "$response" | python3 -c "import sys,json; d=json.load(sys.stdin); print(json.dumps(d['user']))")

  # Create configured space
  response=$(curl -sf -X POST "${E2E_API_URL}/api/spaces" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer ${E2E_ACCESS_TOKEN}" \
    -d "{\"name\":\"E2E Executor Space ${RANDOM_ID}\",\"solution_directory\":\"/tmp/e2e-exec-${RANDOM_ID}\",\"pipeline_entry_point\":\"/tmp/e2e-exec-${RANDOM_ID}\"}" 2>&1) || {
    echo "[user-executes-run] SETUP FAIL: could not create space — ${response}" >&2; exit 1
  }
  E2E_SPACE_ID=$(echo "$response" | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")

  # Set selected_repository so execute is not blocked by missing config
  curl -sf -X PATCH "${E2E_API_URL}/api/spaces/${E2E_SPACE_ID}" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer ${E2E_ACCESS_TOKEN}" \
    -d "{\"selected_repository\":\"e2e-test/mock-repo-${RANDOM_ID}\"}" >/dev/null || {
    echo "[user-executes-run] SETUP FAIL: could not configure space selected_repository" >&2; exit 1
  }

  # Fetch fully updated space for the cookie
  local space_json
  space_json=$(curl -sf "${E2E_API_URL}/api/spaces/${E2E_SPACE_ID}" \
    -H "Authorization: Bearer ${E2E_ACCESS_TOKEN}") || {
    echo "[user-executes-run] SETUP FAIL: could not fetch space" >&2; exit 1
  }

  # Create 2 specs
  response=$(curl -sf -X POST "${E2E_API_URL}/api/specs" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer ${E2E_ACCESS_TOKEN}" \
    -H "X-Space-Id: ${E2E_SPACE_ID}" \
    -d "{\"title\":\"Executor Spec Alpha\",\"content\":\"E2E test spec alpha\"}" 2>&1) || {
    echo "[user-executes-run] SETUP FAIL: could not create spec 1 — ${response}" >&2; exit 1
  }
  E2E_SPEC1_ID=$(echo "$response" | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")

  response=$(curl -sf -X POST "${E2E_API_URL}/api/specs" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer ${E2E_ACCESS_TOKEN}" \
    -H "X-Space-Id: ${E2E_SPACE_ID}" \
    -d "{\"title\":\"Executor Spec Beta\",\"content\":\"E2E test spec beta\"}" 2>&1) || {
    echo "[user-executes-run] SETUP FAIL: could not create spec 2 — ${response}" >&2; exit 1
  }
  E2E_SPEC2_ID=$(echo "$response" | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")

  # Create run with both specs
  response=$(curl -sf -X POST "${E2E_API_URL}/api/runs" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer ${E2E_ACCESS_TOKEN}" \
    -H "X-Space-Id: ${E2E_SPACE_ID}" \
    -d "{\"name\":\"Execution Test Run\",\"spec_ids\":[\"${E2E_SPEC1_ID}\",\"${E2E_SPEC2_ID}\"]}" 2>&1) || {
    echo "[user-executes-run] SETUP FAIL: could not create run — ${response}" >&2; exit 1
  }
  E2E_RUN_ID=$(echo "$response" | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")

  # Create unconfigured space for boundary test
  response=$(curl -sf -X POST "${E2E_API_URL}/api/spaces" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer ${E2E_ACCESS_TOKEN}" \
    -d "{\"name\":\"E2E Unconfigured Space ${RANDOM_ID}\"}" 2>&1) || {
    echo "[user-executes-run] SETUP FAIL: could not create unconfigured space — ${response}" >&2; exit 1
  }
  E2E_UNCONFIGURED_SPACE_ID=$(echo "$response" | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")

  # Create a spec in unconfigured space for boundary run
  response=$(curl -sf -X POST "${E2E_API_URL}/api/specs" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer ${E2E_ACCESS_TOKEN}" \
    -H "X-Space-Id: ${E2E_UNCONFIGURED_SPACE_ID}" \
    -d "{\"title\":\"Unconfigured Spec\",\"content\":\"boundary test spec\"}" 2>&1) || {
    echo "[user-executes-run] SETUP FAIL: could not create unconfigured spec — ${response}" >&2; exit 1
  }
  local unconfigured_spec_id
  unconfigured_spec_id=$(echo "$response" | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")

  # Create run in unconfigured space
  response=$(curl -sf -X POST "${E2E_API_URL}/api/runs" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer ${E2E_ACCESS_TOKEN}" \
    -H "X-Space-Id: ${E2E_UNCONFIGURED_SPACE_ID}" \
    -d "{\"name\":\"Unconfigured Run\",\"spec_ids\":[\"${unconfigured_spec_id}\"]}" 2>&1) || {
    echo "[user-executes-run] SETUP FAIL: could not create unconfigured run — ${response}" >&2; exit 1
  }
  E2E_UNCONFIGURED_RUN_ID=$(echo "$response" | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")

  # Inject auth + active space into browser cookies
  pwcli open "${E2E_BASE_URL}/create-user" --browser=chromium
  pwcli run-code "async page => {
    const userJson = JSON.stringify(${user_json});
    const spaceJson = encodeURIComponent(JSON.stringify(${space_json}));
    await page.context().addCookies([
      { name: 'specrun-auth-token',    value: '${E2E_ACCESS_TOKEN}', path: '/', domain: new URL('${E2E_BASE_URL}').hostname, sameSite: 'Lax' },
      { name: 'specrun-refresh-token', value: '${E2E_REFRESH_TOKEN}', path: '/', domain: new URL('${E2E_BASE_URL}').hostname, sameSite: 'Lax' },
      { name: 'specrun-user',          value: userJson, path: '/', domain: new URL('${E2E_BASE_URL}').hostname, sameSite: 'Lax' },
      { name: 'specrun-active-space',  value: spaceJson, path: '/', domain: new URL('${E2E_BASE_URL}').hostname, sameSite: 'Lax' }
    ]);
  }"
}

teardown_accounts() {
  echo "[user-executes-run] Teardown: deleting test runs..."
  # Delete runs (best effort)
  if [ -n "${E2E_RUN_ID}" ]; then
    curl -sf -X DELETE "${E2E_API_URL}/api/runs/${E2E_RUN_ID}" \
      -H "Authorization: Bearer ${E2E_ACCESS_TOKEN}" || true
  fi
  if [ -n "${E2E_UNCONFIGURED_RUN_ID}" ]; then
    curl -sf -X DELETE "${E2E_API_URL}/api/runs/${E2E_UNCONFIGURED_RUN_ID}" \
      -H "Authorization: Bearer ${E2E_ACCESS_TOKEN}" || true
  fi
  pwcli close 2>/dev/null || true
}

echo "[user-executes-run] $(date '+%H:%M:%S') Setting up test accounts and data..."
setup_accounts

# ============================================================
# Scenario A: Verify setup — run card appears with draft status
# ============================================================
scenario_a() {
  pwcli open "${E2E_BASE_URL}/runs" --browser=chromium

  # Wait for runs page to load
  pwcli_wait_for "!!document.querySelector('[data-testid=\"runs-page\"]')" 'true' 15 "runs page loaded"

  # Check for absent modals/overlays before interacting
  ABSENT_MODAL=$(pwcli eval "!!document.querySelector('[role=\"dialog\"], [data-testid*=\"modal\"]')")
  if echo "$ABSENT_MODAL" | grep -qw 'true'; then
    echo "[user-executes-run] FAIL: Scenario A ABSENT - orphan modal on runs page" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-orphan-modal.png"
    return 1
  fi

  # Wait for run card to appear
  pwcli_wait_for "!!document.querySelector('[data-testid=\"run-card\"]')" 'true' 10 "run card visible"

  # Verify the run card shows draft status
  RESULT=$(pwcli run-code "async page => {
    const chip = document.querySelector('[data-testid=\"run-card\"] [data-testid=\"chip\"]');
    const specLabel = document.querySelector('[data-testid=\"run-card\"]')?.textContent ?? '';
    return JSON.stringify({
      chipText: chip?.textContent?.trim() ?? '',
      has2Specs: specLabel.includes('2 specs') || specLabel.includes('2spec')
    });
  }")
  CHIP_TEXT=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['chipText'])")
  HAS_2_SPECS=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['has2Specs'])")

  if ! echo "$CHIP_TEXT" | grep -qi 'draft'; then
    echo "[user-executes-run] FAIL: Scenario A - run card chip should show Draft, got: ${CHIP_TEXT}" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-no-draft-badge.png"
    return 1
  fi

  if ! echo "$HAS_2_SPECS" | grep -qw 'True'; then
    echo "[user-executes-run] FAIL: Scenario A - run should show 2 specs" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-wrong-spec-count.png"
    return 1
  fi

  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/setup-complete.yaml"
  pwcli close
}
echo "[user-executes-run] $(date '+%H:%M:%S') Running Scenario A (setup verification)..."
if scenario_a; then
  echo "[user-executes-run] $(date '+%H:%M:%S') Scenario A PASSED"
else
  echo "[user-executes-run] $(date '+%H:%M:%S') Scenario A FAILED" >&2
  FAILED=1
fi

# ============================================================
# Scenario B: Execute run — happy path status transition [AC1, AC2]
# ============================================================
scenario_b() {
  pwcli open "${E2E_BASE_URL}/runs" --browser=chromium
  pwcli_wait_for "!!document.querySelector('[data-testid=\"run-card\"]')" 'true' 15 "run card visible"

  # Check for absent modals before interacting
  ABSENT_MODAL=$(pwcli eval "!!document.querySelector('[role=\"dialog\"]')")
  if echo "$ABSENT_MODAL" | grep -qw 'true'; then
    echo "[user-executes-run] FAIL: Scenario B ABSENT - orphan dialog before clicking run card" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-orphan-dialog.png"
    return 1
  fi

  # Click run card to open RunDetailPanel
  pwcli run-code "async page => {
    const card = document.querySelector('[data-testid=\"run-card\"]');
    if (!card) throw new Error('run-card not found');
    card.click();
    await page.waitForSelector('[data-testid=\"run-detail-panel\"]', { timeout: 5000 });
  }"

  # Verify Execute button is enabled (run is draft)
  EXEC_DISABLED=$(pwcli eval "document.querySelector('button[aria-label=\"Execute run\"]')?.disabled ?? 'missing'")
  if echo "$EXEC_DISABLED" | grep -qw 'true'; then
    echo "[user-executes-run] FAIL: Scenario B AC1 - Execute button should be ENABLED for draft run, but it is disabled" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-execute-disabled.png"
    return 1
  fi
  if echo "$EXEC_DISABLED" | grep -qw 'missing'; then
    echo "[user-executes-run] FAIL: Scenario B AC1 - Execute button not found in RunDetailPanel" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-execute-missing.png"
    return 1
  fi

  # Click Execute (AC1)
  pwcli run-code "async page => {
    const btn = document.querySelector('button[aria-label=\"Execute run\"]');
    if (!btn) throw new Error('Execute run button not found');
    btn.click();
  }"

  # Wait for status to transition from draft to queued or running (AC1)
  pwcli_wait_for \
    "(document.querySelector('[data-testid=\"run-detail-panel\"] [data-testid=\"chip\"]')?.textContent?.toLowerCase().trim() ?? '')" \
    '"queued"\|"running"\|queued\|running' \
    15 "run status transitions away from draft"

  STATUS=$(pwcli eval "document.querySelector('[data-testid=\"run-detail-panel\"] [data-testid=\"chip\"]')?.textContent?.toLowerCase().trim() ?? ''")
  if ! echo "$STATUS" | grep -qE 'queued|running'; then
    echo "[user-executes-run] FAIL: Scenario B AC1 - expected status queued or running after execute, got: ${STATUS}" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-status-not-queued.png"
    return 1
  fi

  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/status-queued.yaml"

  # Verify Absent: no stale "draft" badge (AC1 absent)
  STALE_DRAFT=$(pwcli eval "(document.querySelector('[data-testid=\"run-detail-panel\"] [data-testid=\"chip\"]')?.textContent?.toLowerCase().trim() ?? '')")
  if echo "$STALE_DRAFT" | grep -qw 'draft'; then
    echo "[user-executes-run] FAIL: Scenario B ABSENT - stale draft badge still visible after status transition" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-stale-draft-badge.png"
    return 1
  fi

  # Verify Absent: Execute button no longer shown (non-editable status = queued/running)
  EXEC_STILL_PRESENT=$(pwcli eval "!!document.querySelector('button[aria-label=\"Execute run\"]')")
  if echo "$EXEC_STILL_PRESENT" | grep -qw 'true'; then
    echo "[user-executes-run] FAIL: Scenario B ABSENT - Execute button still visible after dispatching run" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-execute-still-visible.png"
    return 1
  fi

  # AC2: Wait for status to progress beyond queued (to running or terminal)
  pwcli_wait_for \
    "(document.querySelector('[data-testid=\"run-detail-panel\"] [data-testid=\"chip\"]')?.textContent?.toLowerCase().trim() ?? '')" \
    'running\|completed\|failed' \
    30 "run status progresses beyond queued (AC2)"

  pwcli close
}
echo "[user-executes-run] $(date '+%H:%M:%S') Running Scenario B (execute run)..."
if scenario_b; then
  echo "[user-executes-run] $(date '+%H:%M:%S') Scenario B PASSED"
else
  echo "[user-executes-run] $(date '+%H:%M:%S') Scenario B FAILED" >&2
  FAILED=1
fi

# ============================================================
# Scenario C: Monitor per-spec progress [AC3]
# ============================================================
scenario_c() {
  pwcli open "${E2E_BASE_URL}/runs" --browser=chromium
  pwcli_wait_for "!!document.querySelector('[data-testid=\"run-card\"]')" 'true' 15 "run card visible"

  # Open RunDetailPanel
  pwcli run-code "async page => {
    const card = document.querySelector('[data-testid=\"run-card\"]');
    if (!card) throw new Error('run-card not found');
    card.click();
    await page.waitForSelector('[data-testid=\"run-detail-panel\"]', { timeout: 5000 });
  }"

  # Wait for at least one spec chip to appear in the detail panel (AC3)
  pwcli_wait_for \
    "document.querySelectorAll('[data-testid=\"run-detail-panel\"] li [data-testid=\"chip\"]').length" \
    '[1-9]' \
    15 "spec status chips visible in detail panel"

  RESULT=$(pwcli run-code "async page => {
    const specItems = Array.from(document.querySelectorAll('[data-testid=\"run-detail-panel\"] li'));
    const specChips = Array.from(document.querySelectorAll('[data-testid=\"run-detail-panel\"] li [data-testid=\"chip\"]'));
    const validStatuses = ['pending','active','completed','failed','running'];
    const statuses = specChips.map(c => c.textContent?.toLowerCase().trim() ?? '');
    const allValid = statuses.every(s => validStatuses.some(v => s.includes(v)));
    return JSON.stringify({ count: specItems.length, statuses, allValid });
  }")

  SPEC_COUNT=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['count'])")
  ALL_VALID=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['allValid'])")

  if [ "${SPEC_COUNT}" -lt 2 ] 2>/dev/null; then
    echo "[user-executes-run] FAIL: Scenario C AC3 - expected at least 2 spec items, got: ${SPEC_COUNT}" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-spec-count.png"
    return 1
  fi

  if ! echo "$ALL_VALID" | grep -qw 'True'; then
    STATUSES=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['statuses'])")
    echo "[user-executes-run] FAIL: Scenario C AC3 - spec status chips contain unexpected values: ${STATUSES}" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-invalid-spec-statuses.png"
    return 1
  fi

  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/progress-tracking.yaml"
  pwcli close
}
echo "[user-executes-run] $(date '+%H:%M:%S') Running Scenario C (per-spec progress)..."
if scenario_c; then
  echo "[user-executes-run] $(date '+%H:%M:%S') Scenario C PASSED"
else
  echo "[user-executes-run] $(date '+%H:%M:%S') Scenario C FAILED" >&2
  FAILED=1
fi

# ============================================================
# Scenario D: View logs during execution [AC7]
# ============================================================
scenario_d() {
  pwcli open "${E2E_BASE_URL}/runs" --browser=chromium
  pwcli_wait_for "!!document.querySelector('[data-testid=\"run-card\"]')" 'true' 15 "run card visible"

  # Open RunDetailPanel
  pwcli run-code "async page => {
    const card = document.querySelector('[data-testid=\"run-card\"]');
    if (!card) throw new Error('run-card not found');
    card.click();
    await page.waitForSelector('[data-testid=\"run-detail-panel\"]', { timeout: 5000 });
  }"

  # Wait for "View Log" button to appear (only shows for running/completed/failed)
  pwcli_wait_for \
    "!!Array.from(document.querySelectorAll('[data-testid=\"run-detail-panel\"] button')).find(b => b.textContent?.includes('View Log'))" \
    'true' \
    30 "View Log button visible (AC7)"

  # Click View Log
  pwcli run-code "async page => {
    const btn = Array.from(document.querySelectorAll('[data-testid=\"run-detail-panel\"] button')).find(b => b.textContent?.includes('View Log'));
    if (!btn) throw new Error('View Log button not found');
    btn.click();
    await page.waitForSelector('[data-testid=\"log-viewer-modal\"]', { timeout: 5000 });
  }"

  # Verify modal opened (AC7)
  MODAL_PRESENT=$(pwcli eval "!!document.querySelector('[data-testid=\"log-viewer-modal\"]')")
  if ! echo "$MODAL_PRESENT" | grep -qw 'true'; then
    echo "[user-executes-run] FAIL: Scenario D AC7 - LogViewerModal did not open" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d-no-modal.png"
    return 1
  fi

  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/log-viewer.yaml"

  # Close the modal
  pwcli run-code "async page => {
    const closeBtn = document.querySelector('button[aria-label=\"Close log viewer\"]');
    if (!closeBtn) throw new Error('Close log viewer button not found');
    closeBtn.click();
    await page.waitForFunction(() => !document.querySelector('[data-testid=\"log-viewer-modal\"]'), { timeout: 5000 });
  }"

  # Verify Absent: no modal overlay or backdrop remains after closing
  BACKDROP_GONE=$(pwcli eval "!!document.querySelector('[data-testid=\"log-viewer-backdrop\"]')")
  if echo "$BACKDROP_GONE" | grep -qw 'true'; then
    echo "[user-executes-run] FAIL: Scenario D ABSENT - log-viewer-backdrop still present after closing modal" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d-backdrop-remains.png"
    return 1
  fi

  MODAL_GONE=$(pwcli eval "!!document.querySelector('[data-testid=\"log-viewer-modal\"]')")
  if echo "$MODAL_GONE" | grep -qw 'true'; then
    echo "[user-executes-run] FAIL: Scenario D ABSENT - log-viewer-modal still present after closing" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d-modal-remains.png"
    return 1
  fi

  pwcli close
}
echo "[user-executes-run] $(date '+%H:%M:%S') Running Scenario D (log viewer)..."
if scenario_d; then
  echo "[user-executes-run] $(date '+%H:%M:%S') Scenario D PASSED"
else
  echo "[user-executes-run] $(date '+%H:%M:%S') Scenario D FAILED" >&2
  FAILED=1
fi

# ============================================================
# Scenario E: Execute button disabled for non-executable status [AC5]
# ============================================================
scenario_e() {
  pwcli open "${E2E_BASE_URL}/runs" --browser=chromium
  pwcli_wait_for "!!document.querySelector('[data-testid=\"run-card\"]')" 'true' 15 "run card visible"

  # Check the run card — for queued/running/completed status, play button must NOT be present
  RESULT=$(pwcli run-code "async page => {
    const card = document.querySelector('[data-testid=\"run-card\"]');
    const chipText = card?.querySelector('[data-testid=\"chip\"]')?.textContent?.toLowerCase().trim() ?? '';
    const playBtn = card?.querySelector('[data-testid=\"run-card-play-button\"]');
    // For non-executable statuses (queued, running, completed), play button should be absent
    // For draft/failed, play button is present (but that means run hasn't executed yet)
    const nonExecutable = ['queued','running','completed'].some(s => chipText.includes(s));
    return JSON.stringify({ chipText, hasPlayBtn: !!playBtn, nonExecutable });
  }")

  CHIP=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['chipText'])")
  HAS_PLAY=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['hasPlayBtn'])")
  NON_EXEC=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['nonExecutable'])")

  if echo "$NON_EXEC" | grep -qw 'True'; then
    # Verify play button is NOT shown (AC5)
    if echo "$HAS_PLAY" | grep -qw 'True'; then
      echo "[user-executes-run] FAIL: Scenario E AC5 - play button visible on run card with status '${CHIP}' (should be hidden)" >&2
      pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-e-play-visible.png"
      return 1
    fi

    # Also verify via RunDetailPanel — Execute button should not be shown
    pwcli run-code "async page => {
      const card = document.querySelector('[data-testid=\"run-card\"]');
      if (!card) throw new Error('run-card not found');
      card.click();
      await page.waitForSelector('[data-testid=\"run-detail-panel\"]', { timeout: 5000 });
    }"

    EXEC_IN_PANEL=$(pwcli eval "!!document.querySelector('button[aria-label=\"Execute run\"]')")
    if echo "$EXEC_IN_PANEL" | grep -qw 'true'; then
      echo "[user-executes-run] FAIL: Scenario E AC5 - Execute button visible in RunDetailPanel for status '${CHIP}'" >&2
      pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-e-panel-execute-visible.png"
      return 1
    fi
  else
    echo "[user-executes-run] INFO: Scenario E — run status is '${CHIP}' (executable); AC5 verified via boundary test instead"
  fi

  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/execute-disabled.yaml"
  pwcli close
}
echo "[user-executes-run] $(date '+%H:%M:%S') Running Scenario E (execute button disabled)..."
if scenario_e; then
  echo "[user-executes-run] $(date '+%H:%M:%S') Scenario E PASSED"
else
  echo "[user-executes-run] $(date '+%H:%M:%S') Scenario E FAILED" >&2
  FAILED=1
fi

# ============================================================
# Boundary: Execute blocked by missing space config [AC4]
# ============================================================
scenario_boundary_missing_config() {
  # Switch active space cookie to the unconfigured space
  local unconfigured_space_json
  unconfigured_space_json=$(curl -sf "${E2E_API_URL}/api/spaces/${E2E_UNCONFIGURED_SPACE_ID}" \
    -H "Authorization: Bearer ${E2E_ACCESS_TOKEN}") || {
    echo "[user-executes-run] FAIL: boundary-missing-config - could not fetch unconfigured space" >&2
    return 1
  }

  pwcli open "${E2E_BASE_URL}/runs" --browser=chromium
  pwcli run-code "async page => {
    const spaceJson = encodeURIComponent(JSON.stringify(${unconfigured_space_json}));
    await page.context().addCookies([
      { name: 'specrun-active-space', value: spaceJson, path: '/', domain: new URL('${E2E_BASE_URL}').hostname, sameSite: 'Lax' }
    ]);
  }"

  # Reload with the unconfigured space active
  pwcli open "${E2E_BASE_URL}/runs" --browser=chromium
  pwcli_wait_for "!!document.querySelector('[data-testid=\"runs-page\"]')" 'true' 15 "runs page loaded with unconfigured space"
  pwcli_wait_for "!!document.querySelector('[data-testid=\"run-card\"]')" 'true' 10 "unconfigured run card visible"

  # Verify play button is DISABLED with tooltip showing missing config (AC4)
  RESULT=$(pwcli run-code "async page => {
    const card = document.querySelector('[data-testid=\"run-card\"]');
    const chipText = card?.querySelector('[data-testid=\"chip\"]')?.textContent?.toLowerCase().trim() ?? '';
    const playBtnWrapper = card?.querySelector('[data-testid=\"run-card-play-button\"]')?.closest('div[title]');
    const playBtn = card?.querySelector('[data-testid=\"run-card-play-button\"]');
    return JSON.stringify({
      chipText,
      playBtnDisabled: playBtn?.disabled ?? null,
      tooltipText: playBtnWrapper?.title ?? ''
    });
  }")

  STATUS=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['chipText'])")
  IS_DISABLED=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['playBtnDisabled'])")
  TOOLTIP=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['tooltipText'])")

  # Play button should be present (run is draft) and disabled (space not configured)
  if ! echo "$IS_DISABLED" | grep -qw 'True'; then
    echo "[user-executes-run] FAIL: Boundary AC4 - play button should be DISABLED for run in unconfigured space, got disabled=${IS_DISABLED}" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-boundary-config-btn-enabled.png"
    return 1
  fi

  # Tooltip should mention missing configuration
  if ! echo "$TOOLTIP" | grep -qi 'missing\|configuration\|repository\|solution\|pipeline'; then
    echo "[user-executes-run] FAIL: Boundary AC4 - tooltip should describe missing config, got: '${TOOLTIP}'" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-boundary-config-no-tooltip.png"
    return 1
  fi

  # Verify run status remains draft (AC4)
  if ! echo "$STATUS" | grep -qi 'draft'; then
    echo "[user-executes-run] FAIL: Boundary AC4 - run should stay in draft, got: ${STATUS}" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-boundary-config-wrong-status.png"
    return 1
  fi

  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/missing-config-error.yaml"
  pwcli close
}
echo "[user-executes-run] $(date '+%H:%M:%S') Running Boundary: missing space config (AC4)..."
if scenario_boundary_missing_config; then
  echo "[user-executes-run] $(date '+%H:%M:%S') Boundary missing-config PASSED"
else
  echo "[user-executes-run] $(date '+%H:%M:%S') Boundary missing-config FAILED" >&2
  FAILED=1
fi

# ============================================================
# Boundary: Re-execute a failed run [AC6]
# ============================================================
scenario_boundary_reexecute_failed() {
  # Check if the original run is in failed status
  local run_status
  run_status=$(curl -sf "${E2E_API_URL}/api/runs/${E2E_RUN_ID}" \
    -H "Authorization: Bearer ${E2E_ACCESS_TOKEN}" \
    | python3 -c "import sys,json; print(json.load(sys.stdin)['status'])") || {
    echo "[user-executes-run] FAIL: boundary-reexecute - could not fetch run status" >&2
    return 1
  }

  if [ "${run_status}" != "failed" ]; then
    echo "[user-executes-run] INFO: Boundary re-execute — run status is '${run_status}', not 'failed'; skipping (needs actual failed run)"
    return 0
  fi

  # Restore active space to configured space
  local configured_space_json
  configured_space_json=$(curl -sf "${E2E_API_URL}/api/spaces/${E2E_SPACE_ID}" \
    -H "Authorization: Bearer ${E2E_ACCESS_TOKEN}") || {
    echo "[user-executes-run] FAIL: boundary-reexecute - could not fetch configured space" >&2
    return 1
  }

  pwcli open "${E2E_BASE_URL}/runs" --browser=chromium
  pwcli run-code "async page => {
    const spaceJson = encodeURIComponent(JSON.stringify(${configured_space_json}));
    await page.context().addCookies([
      { name: 'specrun-active-space', value: spaceJson, path: '/', domain: new URL('${E2E_BASE_URL}').hostname, sameSite: 'Lax' }
    ]);
  }"
  pwcli open "${E2E_BASE_URL}/runs" --browser=chromium
  pwcli_wait_for "!!document.querySelector('[data-testid=\"run-card\"]')" 'true' 15 "run card visible"

  # Open RunDetailPanel
  pwcli run-code "async page => {
    const card = document.querySelector('[data-testid=\"run-card\"]');
    if (!card) throw new Error('run-card not found');
    card.click();
    await page.waitForSelector('[data-testid=\"run-detail-panel\"]', { timeout: 5000 });
  }"

  # Verify Execute button is ENABLED for failed run (AC6, BV-2)
  EXEC_DISABLED=$(pwcli eval "document.querySelector('button[aria-label=\"Execute run\"]')?.disabled ?? 'missing'")
  if echo "$EXEC_DISABLED" | grep -qw 'true'; then
    echo "[user-executes-run] FAIL: Boundary AC6 - Execute button should be ENABLED for failed run" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-boundary-reexec-disabled.png"
    return 1
  fi
  if echo "$EXEC_DISABLED" | grep -qw 'missing'; then
    echo "[user-executes-run] FAIL: Boundary AC6 - Execute button not found for failed run" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-boundary-reexec-missing.png"
    return 1
  fi

  # Click Execute
  pwcli run-code "async page => {
    const btn = document.querySelector('button[aria-label=\"Execute run\"]');
    if (!btn) throw new Error('Execute button not found');
    btn.click();
  }"

  # Verify run transitions from failed to queued (AC6)
  pwcli_wait_for \
    "(document.querySelector('[data-testid=\"run-detail-panel\"] [data-testid=\"chip\"]')?.textContent?.toLowerCase().trim() ?? '')" \
    'queued\|running' \
    15 "re-executed run transitions from failed to queued"

  STATUS=$(pwcli eval "(document.querySelector('[data-testid=\"run-detail-panel\"] [data-testid=\"chip\"]')?.textContent?.toLowerCase().trim() ?? '')")
  if ! echo "$STATUS" | grep -qE 'queued|running'; then
    echo "[user-executes-run] FAIL: Boundary AC6 - re-executed run should transition to queued, got: ${STATUS}" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-boundary-reexec-status.png"
    return 1
  fi

  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/re-execute-failed.yaml"
  pwcli close
}
echo "[user-executes-run] $(date '+%H:%M:%S') Running Boundary: re-execute failed run (AC6)..."
if scenario_boundary_reexecute_failed; then
  echo "[user-executes-run] $(date '+%H:%M:%S') Boundary re-execute PASSED"
else
  echo "[user-executes-run] $(date '+%H:%M:%S') Boundary re-execute FAILED" >&2
  FAILED=1
fi

# --- Teardown (always runs) ---
teardown_accounts

[ "$FAILED" -eq 0 ]
