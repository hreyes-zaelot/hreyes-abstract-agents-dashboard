#!/usr/bin/env bash
# user-creates-account-and-auto-logs-in.spec.sh — E2E scenario: User creates account and auto-logs in
#
# Covers: web/src/app/(auth)/create-user/page.tsx web/src/components/organisms/CreateUserForm/CreateUserForm.tsx web/src/middleware.ts web/src/store/auth.ts web/src/api/auth/auth.api.ts
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/user-creates-account-and-auto-logs-in"
mkdir -p "$SCENARIO_ARTIFACTS"
FAILED=0

# Unique email shared between Scenario B (registration) and Scenario C (duplicate test)
UNIQUE_EMAIL="newuser_$(date +%s)@example.com"

# ---------------------------------------------------------------------------
# Scenario A: Navigation from login page to create-user (AC1)
# ---------------------------------------------------------------------------

scenario_a() {
  pwcli open "$E2E_BASE_URL/login" --browser=chromium
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/login-page-before-navigate-create.png"
  pwcli run-code "async page => { await page.click('a[href=\"/create-user\"]'); }"
  pwcli_wait_for "window.location.pathname" '"/create-user"' 10 "navigate to /create-user"
  NAV_PATH=$(pwcli eval "window.location.pathname")
  if ! echo "$NAV_PATH" | grep -q '"/create-user"'; then
    echo "[create-user] FAIL: AC1 - expected /create-user after clicking link, got $NAV_PATH" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-a-navigation.png"
    pwcli close 2>/dev/null || true
    return 1
  fi
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-user-page-via-login-link.png"
  pwcli close 2>/dev/null || true
  return 0
}

echo "[create-user] Running Scenario A: Navigation from login page..."
if scenario_a; then
  echo "[create-user] Scenario A PASSED"
else
  echo "[create-user] Scenario A FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario B: Happy path registration and auto-login (AC2-AC7)
# ---------------------------------------------------------------------------

scenario_b() {
  pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-user-page-loaded.png"

  CURRENT_PATH=$(pwcli eval "window.location.pathname")
  if ! echo "$CURRENT_PATH" | grep -q '"/create-user"'; then
    echo "[create-user] FAIL: AC2 - expected /create-user, got $CURRENT_PATH" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-not-on-create-user.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # AC3: Create Account button disabled when fields empty
  BUTTON_DISABLED=$(pwcli eval "document.querySelector('[data-testid=\"create-user-submit-button\"]')?.disabled")
  if ! echo "$BUTTON_DISABLED" | grep -qw 'true'; then
    echo "[create-user] FAIL: AC3 - submit button should be disabled when fields empty" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac3-not-disabled.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # Absent elements check: no SidePanel, ConfirmDialog, or toast notifications
  ABSENT_SIDEPANEL=$(pwcli eval "!!document.querySelector('[data-testid=side-panel], [role=dialog]')")
  if echo "$ABSENT_SIDEPANEL" | grep -qw 'true'; then
    echo "[create-user] FAIL: ABSENT - SidePanel or dialog visible on create-user load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-overlay.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  ABSENT_TOAST=$(pwcli eval "!!document.querySelector('[data-testid*=toast], [role=status]')")
  if echo "$ABSENT_TOAST" | grep -qw 'true'; then
    echo "[create-user] FAIL: ABSENT - stale toast notification on create-user load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-toast.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'New User'); }"
  pwcli run-code "async page => { await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); }"
  pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'SecurePass123'); }"

  # AC4: Create Account button enabled when all fields valid
  BUTTON_ENABLED=$(pwcli eval "document.querySelector('[data-testid=\"create-user-submit-button\"]')?.disabled")
  if echo "$BUTTON_ENABLED" | grep -qw 'true'; then
    echo "[create-user] FAIL: AC4 - submit button should be enabled when all fields valid" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac4-still-disabled.png"
    pwcli close 2>/dev/null || true
    return 1
  fi
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-user-form-filled.png"

  pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

  # AC5: Redirected to /create-space
  pwcli_wait_for "window.location.pathname" '"/create-space"' 10 "redirect to /create-space"
  CREATE_SPACE_PATH=$(pwcli eval "window.location.pathname")
  if ! echo "$CREATE_SPACE_PATH" | grep -q '"/create-space"'; then
    echo "[create-user] FAIL: AC5 - expected redirect to /create-space, got $CREATE_SPACE_PATH" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac5-no-redirect.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # Absent elements after redirect: no loading spinners, no error banners
  ABSENT_SPINNER=$(pwcli eval "!!document.querySelector('[data-testid*=loading], [aria-label=Loading], [role=progressbar]')")
  if echo "$ABSENT_SPINNER" | grep -qw 'true'; then
    echo "[create-user] FAIL: ABSENT - loading spinner visible after redirect to /create-space" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-spinner-create-space.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  ABSENT_ERROR=$(pwcli eval "!!document.querySelector('[role=alert], .error-banner, [data-testid*=error]')")
  if echo "$ABSENT_ERROR" | grep -qw 'true'; then
    echo "[create-user] FAIL: ABSENT - error banner visible after redirect to /create-space" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-error-create-space.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # Absent: no browser console errors after auth store change
  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[create-user] FAIL: ABSENT - browser console errors after auto-login: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-console-errors.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-user-redirect-to-create-space.png"

  # AC6: Auth token present
  TOKEN_STORED=$(pwcli eval "document.cookie.includes('specrun-auth-token')")
  if ! echo "$TOKEN_STORED" | grep -qw 'true'; then
    echo "[create-user] FAIL: AC6 - auth token not stored after account creation" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac6-no-token.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # Complete space creation
  pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'E2E Test Space'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

  # AC7: Redirected to /specs
  pwcli_wait_for "window.location.pathname" '"/specs"' 10 "redirect to /specs after space creation"
  AFTER_SPECS=$(pwcli eval "window.location.pathname")
  if ! echo "$AFTER_SPECS" | grep -q '"/specs"'; then
    echo "[create-user] FAIL: AC7 - /specs not accessible after space creation, got $AFTER_SPECS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac7-not-specs.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # Absent elements after final redirect: no loading spinners, no stale toasts, no console errors
  ABSENT_SPINNER2=$(pwcli eval "!!document.querySelector('[data-testid*=loading], [aria-label=Loading], [role=progressbar]')")
  if echo "$ABSENT_SPINNER2" | grep -qw 'true'; then
    echo "[create-user] FAIL: ABSENT - loading spinner visible after redirect to /specs" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-spinner-specs.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  ABSENT_TOAST2=$(pwcli eval "!!document.querySelector('[data-testid*=toast], [role=status]')")
  if echo "$ABSENT_TOAST2" | grep -qw 'true'; then
    echo "[create-user] FAIL: ABSENT - stale toast visible after redirect to /specs" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-toast-specs.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  _CONSOLE_OUT2=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG2=$(echo "$_CONSOLE_OUT2" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS2=$( { [ -n "$_CONSOLE_LOG2" ] && grep '\[ERROR\]' "$_CONSOLE_LOG2" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS2" ]; then
    echo "[create-user] FAIL: ABSENT - browser console errors after space creation: $CONSOLE_ERRORS2" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-console-errors-specs.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/specs-accessible-after-create-user.png"
  pwcli close 2>/dev/null || true
  return 0
}

echo "[create-user] Running Scenario B: Happy path registration..."
if scenario_b; then
  echo "[create-user] Scenario B PASSED"
else
  echo "[create-user] Scenario B FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario C: Duplicate email rejection (AC8, AC9)
# ---------------------------------------------------------------------------

scenario_c() {
  pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
  pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'Duplicate User'); }"
  pwcli run-code "async page => { await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); }"
  pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'AnotherPass123'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

  # AC8: Should stay on /create-user
  DUP_PATH=$(pwcli eval "window.location.pathname")
  if ! echo "$DUP_PATH" | grep -q '"/create-user"'; then
    echo "[create-user] FAIL: AC8 - should stay on /create-user after duplicate email, got $DUP_PATH" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-wrong-redirect.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # AC8: Error message visible
  pwcli_wait_for "!!document.querySelector('[data-testid=\"create-user-error-message\"]')" 'true' 5 "duplicate error visible"
  DUP_ERROR=$(pwcli eval "document.querySelector('[data-testid=\"create-user-error-message\"]')?.textContent")
  if echo "$DUP_ERROR" | grep -qw 'null\|undefined\|""'; then
    echo "[create-user] FAIL: AC8 - error message not shown after duplicate email" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-no-error-msg.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # AC9: Form still editable (button not disabled)
  BUTTON_AFTER_ERROR=$(pwcli eval "document.querySelector('[data-testid=\"create-user-submit-button\"]')?.disabled")
  if echo "$BUTTON_AFTER_ERROR" | grep -qw 'true'; then
    echo "[create-user] FAIL: AC9 - submit button should not be disabled after error" >&2
    pwcli close 2>/dev/null || true
    return 1
  fi

  # Absent: no loading spinner after error
  ABSENT_SPINNER=$(pwcli eval "!!document.querySelector('[data-testid*=loading], [aria-label=Loading], [role=progressbar]')")
  if echo "$ABSENT_SPINNER" | grep -qw 'true'; then
    echo "[create-user] FAIL: ABSENT - loading spinner visible after duplicate email error" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-absent-spinner.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-user-duplicate-email-error.png"
  pwcli close 2>/dev/null || true
  return 0
}

echo "[create-user] Running Scenario C: Duplicate email rejection..."
if scenario_c; then
  echo "[create-user] Scenario C PASSED"
else
  echo "[create-user] Scenario C FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario D: Name too short boundary (AC10)
# ---------------------------------------------------------------------------

scenario_d() {
  pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
  pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'A'); }"
  pwcli run-code "async page => { await page.fill('input[name=\"email\"]', 'valid@example.com'); }"
  pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'SecurePass123'); }"
  SHORT_NAME_DISABLED=$(pwcli eval "document.querySelector('[data-testid=\"create-user-submit-button\"]')?.disabled")
  if ! echo "$SHORT_NAME_DISABLED" | grep -qw 'true'; then
    echo "[create-user] FAIL: AC10 - button should be disabled with name < 2 chars" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d-short-name.png"
    pwcli close 2>/dev/null || true
    return 1
  fi
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-user-name-too-short.png"
  pwcli close 2>/dev/null || true
  return 0
}

echo "[create-user] Running Scenario D: Name too short boundary..."
if scenario_d; then
  echo "[create-user] Scenario D PASSED"
else
  echo "[create-user] Scenario D FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario E: Password too short boundary (AC11)
# ---------------------------------------------------------------------------

scenario_e() {
  pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
  pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'Valid Name'); }"
  pwcli run-code "async page => { await page.fill('input[name=\"email\"]', 'valid@example.com'); }"
  pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'Short1'); }"
  SHORT_PASS_DISABLED=$(pwcli eval "document.querySelector('[data-testid=\"create-user-submit-button\"]')?.disabled")
  if ! echo "$SHORT_PASS_DISABLED" | grep -qw 'true'; then
    echo "[create-user] FAIL: AC11 - button should be disabled with password < 8 chars" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-e-short-pass.png"
    pwcli close 2>/dev/null || true
    return 1
  fi
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-user-password-too-short.png"
  pwcli close 2>/dev/null || true
  return 0
}

echo "[create-user] Running Scenario E: Password too short boundary..."
if scenario_e; then
  echo "[create-user] Scenario E PASSED"
else
  echo "[create-user] Scenario E FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Teardown
# ---------------------------------------------------------------------------

echo "[create-user] Teardown..."
pwcli close 2>/dev/null || true

[ "$FAILED" -eq 0 ]
