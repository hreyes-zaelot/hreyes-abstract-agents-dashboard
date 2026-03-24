#!/usr/bin/env bash
# user-logs-in-with-valid-credentials.spec.sh — E2E scenario: User logs in with valid credentials
#
# Covers: web/src/app/(auth)/login/page.tsx web/src/components/organisms/LoginForm/LoginForm.tsx web/src/middleware.ts web/src/store/auth.ts web/src/api/auth/auth.api.ts
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/user-logs-in-with-valid-credentials"
mkdir -p "$SCENARIO_ARTIFACTS"
FAILED=0

# ---------------------------------------------------------------------------
# Scenario A: Setup — create testuser@example.com (idempotent)
# ---------------------------------------------------------------------------

scenario_a() {
  pwcli open "$E2E_BASE_URL/create-user" --browser=chromium
  pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'Test User'); await page.fill('input[name=\"email\"]', 'testuser@example.com'); await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"
  SETUP_PATH=$(pwcli eval "window.location.pathname")
  if echo "$SETUP_PATH" | grep -q '"/create-space"'; then
    pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'Test Space'); }"
    pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"
  fi
  pwcli close 2>/dev/null || true
  return 0
}

echo "[user-logs-in] Running Scenario A: Setup (idempotent)..."
if scenario_a; then
  echo "[user-logs-in] Scenario A PASSED"
else
  echo "[user-logs-in] Scenario A FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario B: Happy path login (AC1, AC2, AC3, AC6, AC7)
# ---------------------------------------------------------------------------

scenario_b() {
  pwcli open "$E2E_BASE_URL/login" --browser=chromium
  pwcli snapshot --filename="$SCENARIO_ARTIFACTS/login-page-loaded.yaml"
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/login-page-loaded.png"

  # Assert current URL is /login
  CURRENT_PATH=$(pwcli eval "window.location.pathname")
  if ! echo "$CURRENT_PATH" | grep -q '"/login"'; then
    echo "[user-logs-in] FAIL: B - expected /login, got $CURRENT_PATH" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-not-on-login.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # AC6: Sign In button disabled when fields empty
  BUTTON_DISABLED=$(pwcli eval "document.querySelector('[data-testid=\"login-submit-button\"]')?.disabled")
  if ! echo "$BUTTON_DISABLED" | grep -qw 'true'; then
    echo "[user-logs-in] FAIL: AC6 - submit button should be disabled when fields empty" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac6-empty.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # Absent elements: no overlays, toasts, or error banners on initial load
  ABSENT_OVERLAY=$(pwcli eval "!!document.querySelector('[role=dialog], [data-testid*=modal], dialog[open]')")
  if echo "$ABSENT_OVERLAY" | grep -qw 'true'; then
    echo "[user-logs-in] FAIL: ABSENT - orphan overlay on login page initial load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-overlay.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  ABSENT_TOAST=$(pwcli eval "!!document.querySelector('[data-testid*=toast], [role=status]')")
  if echo "$ABSENT_TOAST" | grep -qw 'true'; then
    echo "[user-logs-in] FAIL: ABSENT - stale toast on login page initial load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-toast.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  ABSENT_ERROR_BANNER=$(pwcli eval "!!document.querySelector('[role=alert], .error-banner, [data-testid*=error]')")
  if echo "$ABSENT_ERROR_BANNER" | grep -qw 'true'; then
    echo "[user-logs-in] FAIL: ABSENT - error banner on login page initial load" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-error.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # Fill credentials
  pwcli run-code "async page => { await page.fill('input[name=\"email\"]', 'testuser@example.com'); }"
  pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"

  # AC7: Sign In button enabled when both fields filled
  BUTTON_ENABLED=$(pwcli eval "document.querySelector('[data-testid=\"login-submit-button\"]')?.disabled")
  if echo "$BUTTON_ENABLED" | grep -qw 'true'; then
    echo "[user-logs-in] FAIL: AC7 - submit button should be enabled when both fields filled" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac7-still-disabled.png"
    pwcli close 2>/dev/null || true
    return 1
  fi
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/login-form-filled.png"

  # Submit and wait for redirect to /specs
  pwcli run-code "async page => { await page.click('[data-testid=\"login-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

  # AC1: Redirected to /specs
  pwcli_wait_for "window.location.pathname" '"/specs"' 10 "redirect to /specs after login"
  SPECS_PATH=$(pwcli eval "window.location.pathname")
  if ! echo "$SPECS_PATH" | grep -q '"/specs"'; then
    echo "[user-logs-in] FAIL: AC1 - expected redirect to /specs, got $SPECS_PATH" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac1-no-redirect.png"
    pwcli close 2>/dev/null || true
    return 1
  fi
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/login-redirect-to-specs.png"

  # AC2: Auth token cookie present
  TOKEN_STORED=$(pwcli eval "document.cookie.includes('specrun-auth-token')")
  if ! echo "$TOKEN_STORED" | grep -qw 'true'; then
    echo "[user-logs-in] FAIL: AC2 - auth token not stored in cookie" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac2-no-token.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # AC3: /specs accessible in same authenticated session
  pwcli run-code "async page => { await page.goto('${E2E_BASE_URL}/specs'); await page.waitForLoadState('load'); }"
  AFTER_SPECS_PATH=$(pwcli eval "window.location.pathname")
  if ! echo "$AFTER_SPECS_PATH" | grep -q '"/specs"'; then
    echo "[user-logs-in] FAIL: AC3 - /specs not accessible after login, got $AFTER_SPECS_PATH" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-ac3-not-accessible.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # Absent elements after login: no loading spinners, no stale toasts, no error banners, no console errors
  ABSENT_SPINNER=$(pwcli eval "!!document.querySelector('[data-testid*=loading], [aria-label=Loading], [role=progressbar]')")
  if echo "$ABSENT_SPINNER" | grep -qw 'true'; then
    echo "[user-logs-in] FAIL: ABSENT - loading spinner visible after login redirect to /specs" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-spinner.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  ABSENT_TOAST2=$(pwcli eval "!!document.querySelector('[data-testid*=toast], [role=status]')")
  if echo "$ABSENT_TOAST2" | grep -qw 'true'; then
    echo "[user-logs-in] FAIL: ABSENT - stale toast visible after login" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-toast-after.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  ABSENT_ERROR2=$(pwcli eval "!!document.querySelector('[role=alert], .error-banner, [data-testid*=error]')")
  if echo "$ABSENT_ERROR2" | grep -qw 'true'; then
    echo "[user-logs-in] FAIL: ABSENT - error banner visible after login" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-absent-error-after.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  _CONSOLE_OUT=$(pwcli console error 2>/dev/null || echo "")
  _CONSOLE_LOG=$(echo "$_CONSOLE_OUT" | grep -o '\.playwright-cli/[^ )]*\.log' | head -1)
  CONSOLE_ERRORS=$( { [ -n "$_CONSOLE_LOG" ] && grep '\[ERROR\]' "$_CONSOLE_LOG" 2>/dev/null; } || echo "" )
  if [ -n "$CONSOLE_ERRORS" ]; then
    echo "[user-logs-in] FAIL: ABSENT - browser console errors after login: $CONSOLE_ERRORS" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-b-console-errors.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/specs-accessible-after-login.png"
  pwcli close 2>/dev/null || true
  return 0
}

echo "[user-logs-in] Running Scenario B: Happy path login..."
if scenario_b; then
  echo "[user-logs-in] Scenario B PASSED"
else
  echo "[user-logs-in] Scenario B FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario C: Invalid credentials (AC5)
# ---------------------------------------------------------------------------

scenario_c() {
  pwcli open "$E2E_BASE_URL/login" --browser=chromium
  pwcli run-code "async page => { await page.fill('input[name=\"email\"]', 'testuser@example.com'); }"
  pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'WrongPassword999'); }"
  pwcli run-code "async page => { await page.click('[data-testid=\"login-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

  # Should stay on /login
  LOGIN_PATH=$(pwcli eval "window.location.pathname")
  if ! echo "$LOGIN_PATH" | grep -q '"/login"'; then
    echo "[user-logs-in] FAIL: AC5 - should stay on /login after invalid credentials, got $LOGIN_PATH" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-wrong-redirect.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # Error message should be visible
  pwcli_wait_for "!!document.querySelector('[data-testid=\"login-error-message\"]')" 'true' 5 "error message visible"
  ERROR_TEXT=$(pwcli eval "document.querySelector('[data-testid=\"login-error-message\"]')?.textContent")
  if echo "$ERROR_TEXT" | grep -qw 'null\|undefined\|""'; then
    echo "[user-logs-in] FAIL: AC5 - error message not shown after invalid credentials" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-no-error-msg.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # Absent: no loading spinner after error
  ABSENT_SPINNER=$(pwcli eval "!!document.querySelector('[data-testid*=loading], [aria-label=Loading], [role=progressbar]')")
  if echo "$ABSENT_SPINNER" | grep -qw 'true'; then
    echo "[user-logs-in] FAIL: ABSENT - loading spinner visible after invalid credentials error" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-c-absent-spinner.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/login-invalid-credentials-error.png"
  pwcli close 2>/dev/null || true
  return 0
}

echo "[user-logs-in] Running Scenario C: Invalid credentials..."
if scenario_c; then
  echo "[user-logs-in] Scenario C PASSED"
else
  echo "[user-logs-in] Scenario C FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario D: Unauthenticated access to /specs redirects to /login (AC4)
# ---------------------------------------------------------------------------

scenario_d() {
  pwcli open "$E2E_BASE_URL/specs" --browser=chromium
  pwcli_wait_for "window.location.pathname" '"/login"' 10 "redirect to /login for unauthenticated /specs"
  UNAUTH_PATH=$(pwcli eval "window.location.pathname")
  if ! echo "$UNAUTH_PATH" | grep -q '"/login"'; then
    echo "[user-logs-in] FAIL: AC4 - unauthenticated /specs should redirect to /login, got $UNAUTH_PATH" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-d-no-redirect.png"
    pwcli close 2>/dev/null || true
    return 1
  fi
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/unauthenticated-redirect-to-login.png"
  pwcli close 2>/dev/null || true
  return 0
}

echo "[user-logs-in] Running Scenario D: Unauthenticated access blocked..."
if scenario_d; then
  echo "[user-logs-in] Scenario D PASSED"
else
  echo "[user-logs-in] Scenario D FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Scenario E: Partial field entry keeps button disabled (AC8)
# ---------------------------------------------------------------------------

scenario_e() {
  pwcli open "$E2E_BASE_URL/login" --browser=chromium

  # Only email filled
  pwcli run-code "async page => { await page.fill('input[name=\"email\"]', 'testuser@example.com'); }"
  PARTIAL_DISABLED=$(pwcli eval "document.querySelector('[data-testid=\"login-submit-button\"]')?.disabled")
  if ! echo "$PARTIAL_DISABLED" | grep -qw 'true'; then
    echo "[user-logs-in] FAIL: AC8 - button should be disabled with only email filled" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-e-email-only.png"
    pwcli close 2>/dev/null || true
    return 1
  fi

  # Clear email, fill only password
  pwcli run-code "async page => { await page.fill('input[name=\"email\"]', ''); }"
  pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'ValidPassword123'); }"
  PARTIAL_DISABLED2=$(pwcli eval "document.querySelector('[data-testid=\"login-submit-button\"]')?.disabled")
  if ! echo "$PARTIAL_DISABLED2" | grep -qw 'true'; then
    echo "[user-logs-in] FAIL: AC8 - button should be disabled with only password filled" >&2
    pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-e-password-only.png"
    pwcli close 2>/dev/null || true
    return 1
  fi
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/login-partial-fields-button-disabled.png"
  pwcli close 2>/dev/null || true
  return 0
}

echo "[user-logs-in] Running Scenario E: Partial fields keep button disabled..."
if scenario_e; then
  echo "[user-logs-in] Scenario E PASSED"
else
  echo "[user-logs-in] Scenario E FAILED" >&2
  FAILED=1
fi

# ---------------------------------------------------------------------------
# Teardown
# ---------------------------------------------------------------------------

echo "[user-logs-in] Teardown..."
pwcli close 2>/dev/null || true

[ "$FAILED" -eq 0 ]
