#!/usr/bin/env bash
# user-creates-account-and-auto-logs-in.spec.sh — E2E scenario: User creates account and auto-logs in
#
# Covers: web/src/app/(auth)/create-user/page.tsx web/src/components/organisms/CreateUserForm/CreateUserForm.tsx web/src/middleware.ts web/src/store/auth.ts web/src/api/auth/auth.api.ts
#
set -euo pipefail
source "$(dirname "$0")/_lib/playwright-wrapper.sh"
SCENARIO_ARTIFACTS="${E2E_ARTIFACTS_DIR:-.artifacts/playwright-cli}/user-creates-account-and-auto-logs-in"
mkdir -p "$SCENARIO_ARTIFACTS"

# ---------------------------------------------------------------------------
# Scenario C (navigation from login): User clicks "Create account" link
# ---------------------------------------------------------------------------

pwcli open "$E2E_BASE_URL/login" --browser=chromium
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/login-page-before-navigate-create.png"

pwcli click "a[href=\"/create-user\"]"

NAV_PATH=$(pwcli eval "window.location.pathname")
if [ "$NAV_PATH" != "/create-user" ]; then
  echo "[create-user] FAIL: expected /create-user after clicking link, got $NAV_PATH" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-navigation-failed.png"
  pwcli close
  exit 1
fi
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-user-page-via-login-link.png"

# ---------------------------------------------------------------------------
# Scenario A (happy path): New user creates account and auto-logs in
# ---------------------------------------------------------------------------

pwcli open "$E2E_BASE_URL/create-user"
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-user-page-loaded.png"

CURRENT_PATH=$(pwcli eval "window.location.pathname")
if [ "$CURRENT_PATH" != "/create-user" ]; then
  echo "[create-user] FAIL: expected /create-user, got $CURRENT_PATH" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-not-on-create-user.png"
  pwcli close
  exit 1
fi

# AC5 pre-check: empty fields → Create Account button disabled
BUTTON_DISABLED=$(pwcli eval "document.querySelector('[data-testid=\"create-user-submit-button\"]')?.disabled")
if [ "$BUTTON_DISABLED" != "true" ]; then
  echo "[create-user] FAIL: submit button should be disabled when fields empty" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-button-not-disabled-empty.png"
  pwcli close
  exit 1
fi

# Use a unique email to avoid conflicts across runs
UNIQUE_EMAIL="newuser_$(date +%s)@example.com"

pwcli fill "input[name=\"name\"]" "New User"
pwcli fill "input[name=\"email\"]" "$UNIQUE_EMAIL"
pwcli fill "input[name=\"password\"]" "SecurePass123"

# All fields valid → button should be enabled
BUTTON_ENABLED=$(pwcli eval "document.querySelector('[data-testid=\"create-user-submit-button\"]')?.disabled")
if [ "$BUTTON_ENABLED" = "true" ]; then
  echo "[create-user] FAIL: submit button should be enabled when all fields valid" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-button-still-disabled.png"
  pwcli close
  exit 1
fi
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-user-form-filled.png"

pwcli click "[data-testid=\"create-user-submit-button\"]"

# AC5: Verify auto-login and redirect to /specs
SPECS_PATH=$(pwcli eval "window.location.pathname")
if [ "$SPECS_PATH" != "/specs" ]; then
  echo "[create-user] FAIL: expected redirect to /specs after account creation, got $SPECS_PATH" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-no-redirect-to-specs.png"
  pwcli close
  exit 1
fi
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-user-redirect-to-specs.png"

TOKEN_STORED=$(pwcli eval "document.cookie.includes('specrun-auth-token')")
if [ "$TOKEN_STORED" != "true" ]; then
  echo "[create-user] FAIL: auth token not stored after account creation" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-no-token-stored.png"
  pwcli close
  exit 1
fi

# Verify specs accessible after auto-login
pwcli open "$E2E_BASE_URL/specs"
AFTER_SPECS=$(pwcli eval "window.location.pathname")
if [ "$AFTER_SPECS" != "/specs" ]; then
  echo "[create-user] FAIL: /specs not accessible after account creation, got $AFTER_SPECS" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-specs-not-accessible.png"
  pwcli close
  exit 1
fi
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/specs-accessible-after-create-user.png"

# ---------------------------------------------------------------------------
# Scenario B (duplicate email): Error shown, form remains editable
# ---------------------------------------------------------------------------

pwcli open "$E2E_BASE_URL/create-user"
pwcli fill "input[name=\"name\"]" "Duplicate User"
pwcli fill "input[name=\"email\"]" "testuser@example.com"
pwcli fill "input[name=\"password\"]" "AnotherPass123"
pwcli click "[data-testid=\"create-user-submit-button\"]"

DUP_PATH=$(pwcli eval "window.location.pathname")
if [ "$DUP_PATH" != "/create-user" ]; then
  echo "[create-user] FAIL: should stay on /create-user after duplicate email error, got $DUP_PATH" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-wrong-redirect-on-duplicate.png"
  pwcli close
  exit 1
fi

DUP_ERROR=$(pwcli eval "document.querySelector('[data-testid=\"create-user-error-message\"]')?.textContent")
if [ -z "$DUP_ERROR" ]; then
  echo "[create-user] FAIL: error message not shown after duplicate email" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-no-duplicate-error.png"
  pwcli close
  exit 1
fi
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-user-duplicate-email-error.png"

# Form should still be submittable (button not disabled)
BUTTON_AFTER_ERROR=$(pwcli eval "document.querySelector('[data-testid=\"create-user-submit-button\"]')?.disabled")
if [ "$BUTTON_AFTER_ERROR" = "true" ]; then
  echo "[create-user] FAIL: submit button should not be disabled after error" >&2
  pwcli close
  exit 1
fi

# ---------------------------------------------------------------------------
# Business Boundary: Name < 2 chars → button disabled
# ---------------------------------------------------------------------------

pwcli open "$E2E_BASE_URL/create-user"
pwcli fill "input[name=\"name\"]" "A"
pwcli fill "input[name=\"email\"]" "valid@example.com"
pwcli fill "input[name=\"password\"]" "SecurePass123"

SHORT_NAME_DISABLED=$(pwcli eval "document.querySelector('[data-testid=\"create-user-submit-button\"]')?.disabled")
if [ "$SHORT_NAME_DISABLED" != "true" ]; then
  echo "[create-user] FAIL: button should be disabled with name < 2 chars" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-short-name-not-disabled.png"
  pwcli close
  exit 1
fi
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-user-name-too-short.png"

# ---------------------------------------------------------------------------
# Business Boundary: Password < 8 chars → button disabled
# ---------------------------------------------------------------------------

pwcli open "$E2E_BASE_URL/create-user"
pwcli fill "input[name=\"name\"]" "Valid Name"
pwcli fill "input[name=\"email\"]" "valid@example.com"
pwcli fill "input[name=\"password\"]" "Short1"

SHORT_PASS_DISABLED=$(pwcli eval "document.querySelector('[data-testid=\"create-user-submit-button\"]')?.disabled")
if [ "$SHORT_PASS_DISABLED" != "true" ]; then
  echo "[create-user] FAIL: button should be disabled with password < 8 chars" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-short-password-not-disabled.png"
  pwcli close
  exit 1
fi
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-user-password-too-short.png"

pwcli close
echo "[create-user] PASS: all acceptance criteria verified"
