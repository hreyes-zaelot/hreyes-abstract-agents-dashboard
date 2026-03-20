#!/usr/bin/env bash
# user-logs-in-with-valid-credentials.spec.sh — E2E scenario: User logs in with valid credentials
#
# Covers: web/src/app/(auth)/login/page.tsx web/src/components/organisms/LoginForm/LoginForm.tsx web/src/middleware.ts web/src/store/auth.ts web/src/api/auth/auth.api.ts
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/user-logs-in-with-valid-credentials"
mkdir -p "$SCENARIO_ARTIFACTS"

# ---------------------------------------------------------------------------
# Scenario A (happy path): User enters valid email/password, clicks Sign In,
# is redirected to /specs
# ---------------------------------------------------------------------------

pwcli open "$E2E_BASE_URL/login" --browser=chromium
pwcli snapshot --filename="$SCENARIO_ARTIFACTS/login-page-loaded.yaml"
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/login-page-loaded.png"

# AC4 (pre-check): Unauthenticated access to /specs redirects to /login
CURRENT_PATH=$(pwcli eval "window.location.pathname")
if [ "$CURRENT_PATH" != "/login" ]; then
  echo "[user-logs-in] FAIL: expected /login, got $CURRENT_PATH" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-not-on-login.png"
  pwcli close
  exit 1
fi

# AC1 pre-check: empty fields → Sign In button should be disabled
BUTTON_DISABLED=$(pwcli eval "document.querySelector('[data-testid=\"login-submit-button\"]')?.disabled")
if [ "$BUTTON_DISABLED" != "true" ]; then
  echo "[user-logs-in] FAIL: submit button should be disabled when fields empty" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-button-not-disabled-empty.png"
  pwcli close
  exit 1
fi

# Fill valid credentials
pwcli fill "input[name=\"email\"]" "testuser@example.com"
pwcli fill "input[name=\"password\"]" "ValidPassword123"

# After filling both fields — Sign In button should be enabled
BUTTON_DISABLED=$(pwcli eval "document.querySelector('[data-testid=\"login-submit-button\"]')?.disabled")
if [ "$BUTTON_DISABLED" = "true" ]; then
  echo "[user-logs-in] FAIL: submit button should be enabled when fields filled" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-button-still-disabled.png"
  pwcli close
  exit 1
fi

pwcli screenshot --filename="$SCENARIO_ARTIFACTS/login-form-filled.png"

# Submit
pwcli click "[data-testid=\"login-submit-button\"]"

# AC1: Verify redirect to /specs after successful login
SPECS_PATH=$(pwcli eval "window.location.pathname")
if [ "$SPECS_PATH" != "/specs" ]; then
  echo "[user-logs-in] FAIL: expected redirect to /specs, got $SPECS_PATH" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-no-redirect-to-specs.png"
  pwcli close
  exit 1
fi
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/login-redirect-to-specs.png"

# AC2: Verify auth token is stored (cookie)
TOKEN_STORED=$(pwcli eval "document.cookie.includes('specrun-auth-token')")
if [ "$TOKEN_STORED" != "true" ]; then
  echo "[user-logs-in] FAIL: auth token not stored in cookie" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-no-token-stored.png"
  pwcli close
  exit 1
fi

# AC3: Specs page accessible after login (no redirect back to /login)
pwcli open "$E2E_BASE_URL/specs"
AFTER_SPECS_PATH=$(pwcli eval "window.location.pathname")
if [ "$AFTER_SPECS_PATH" != "/specs" ]; then
  echo "[user-logs-in] FAIL: /specs not accessible after login, got $AFTER_SPECS_PATH" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-specs-not-accessible.png"
  pwcli close
  exit 1
fi
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/specs-accessible-after-login.png"

# ---------------------------------------------------------------------------
# Scenario B: Invalid credentials → error message shown, stays on /login
# ---------------------------------------------------------------------------

pwcli open "$E2E_BASE_URL/login"
pwcli fill "input[name=\"email\"]" "testuser@example.com"
pwcli fill "input[name=\"password\"]" "WrongPassword999"
pwcli click "[data-testid=\"login-submit-button\"]"

LOGIN_PATH=$(pwcli eval "window.location.pathname")
if [ "$LOGIN_PATH" != "/login" ]; then
  echo "[user-logs-in] FAIL: should stay on /login after failed login, got $LOGIN_PATH" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-wrong-redirect-after-error.png"
  pwcli close
  exit 1
fi

ERROR_TEXT=$(pwcli eval "document.querySelector('[data-testid=\"login-error-message\"]')?.textContent")
if [ -z "$ERROR_TEXT" ]; then
  echo "[user-logs-in] FAIL: error message not shown after invalid credentials" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-no-error-message.png"
  pwcli close
  exit 1
fi
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/login-invalid-credentials-error.png"

# ---------------------------------------------------------------------------
# Scenario C: Unauthenticated access to /specs redirects to /login
# ---------------------------------------------------------------------------

# Open in a way that clears auth state — navigate to /specs directly
pwcli open "$E2E_BASE_URL/specs"
UNAUTH_PATH=$(pwcli eval "window.location.pathname")
if [ "$UNAUTH_PATH" != "/login" ]; then
  echo "[user-logs-in] FAIL: unauthenticated /specs should redirect to /login, got $UNAUTH_PATH" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-no-redirect-to-login.png"
  pwcli close
  exit 1
fi
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/unauthenticated-redirect-to-login.png"

# ---------------------------------------------------------------------------
# Business Boundary: One empty field → Sign In button disabled
# ---------------------------------------------------------------------------

pwcli open "$E2E_BASE_URL/login"
pwcli fill "input[name=\"email\"]" "testuser@example.com"
PARTIAL_DISABLED=$(pwcli eval "document.querySelector('[data-testid=\"login-submit-button\"]')?.disabled")
if [ "$PARTIAL_DISABLED" != "true" ]; then
  echo "[user-logs-in] FAIL: button should be disabled with only email filled" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-partial-email-only.png"
  pwcli close
  exit 1
fi

pwcli fill "input[name=\"email\"]" ""
pwcli fill "input[name=\"password\"]" "ValidPassword123"
PARTIAL_DISABLED2=$(pwcli eval "document.querySelector('[data-testid=\"login-submit-button\"]')?.disabled")
if [ "$PARTIAL_DISABLED2" != "true" ]; then
  echo "[user-logs-in] FAIL: button should be disabled with only password filled" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-partial-password-only.png"
  pwcli close
  exit 1
fi
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/login-partial-fields-button-disabled.png"

pwcli close
echo "[user-logs-in] PASS: all acceptance criteria verified"
