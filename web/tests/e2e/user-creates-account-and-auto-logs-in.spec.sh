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

pwcli run-code "async page => { await page.click('a[href=\"/create-user\"]'); }"

NAV_PATH=$(pwcli eval "window.location.pathname")
if ! echo "$NAV_PATH" | grep -q '"/create-user"'; then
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
if ! echo "$CURRENT_PATH" | grep -q '"/create-user"'; then
  echo "[create-user] FAIL: expected /create-user, got $CURRENT_PATH" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-not-on-create-user.png"
  pwcli close
  exit 1
fi

# AC5 pre-check: empty fields → Create Account button disabled
BUTTON_DISABLED=$(pwcli eval "document.querySelector('[data-testid=\"create-user-submit-button\"]')?.disabled")
if ! echo "$BUTTON_DISABLED" | grep -qw 'true'; then
  echo "[create-user] FAIL: submit button should be disabled when fields empty" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-button-not-disabled-empty.png"
  pwcli close
  exit 1
fi

# Use a unique email to avoid conflicts across runs
UNIQUE_EMAIL="newuser_$(date +%s)@example.com"

pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'New User'); }"
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'SecurePass123'); }"

# All fields valid → button should be enabled
BUTTON_ENABLED=$(pwcli eval "document.querySelector('[data-testid=\"create-user-submit-button\"]')?.disabled")
if echo "$BUTTON_ENABLED" | grep -qw 'true'; then
  echo "[create-user] FAIL: submit button should be enabled when all fields valid" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-button-still-disabled.png"
  pwcli close
  exit 1
fi
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-user-form-filled.png"

pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# AC5: Verify auto-login — new users are redirected to /create-space (first-time space setup)
CREATE_SPACE_PATH=$(pwcli eval "window.location.pathname")
if ! echo "$CREATE_SPACE_PATH" | grep -q '"/create-space"'; then
  echo "[create-user] FAIL: expected redirect to /create-space after account creation, got $CREATE_SPACE_PATH" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-no-redirect-to-create-space.png"
  pwcli close
  exit 1
fi
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-user-redirect-to-create-space.png"

TOKEN_STORED=$(pwcli eval "document.cookie.includes('specrun-auth-token')")
if ! echo "$TOKEN_STORED" | grep -qw 'true'; then
  echo "[create-user] FAIL: auth token not stored after account creation" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-no-token-stored.png"
  pwcli close
  exit 1
fi

# Complete space creation to verify full onboarding flow reaches /specs
pwcli run-code "async page => { await page.fill('input[name=\"space-name\"]', 'E2E Test Space'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-space-submit\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

# Verify specs accessible after space creation
AFTER_SPECS=$(pwcli eval "window.location.pathname")
if ! echo "$AFTER_SPECS" | grep -q '"/specs"'; then
  echo "[create-user] FAIL: /specs not accessible after space creation, got $AFTER_SPECS" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-specs-not-accessible.png"
  pwcli close
  exit 1
fi
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/specs-accessible-after-create-user.png"

# ---------------------------------------------------------------------------
# Scenario B (duplicate email): Error shown, form remains editable
# ---------------------------------------------------------------------------

# Open fresh browser (no cookies) for duplicate email test
pwcli open "$E2E_BASE_URL/create-user"
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'Duplicate User'); }"
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', '$UNIQUE_EMAIL'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'AnotherPass123'); }"
pwcli run-code "async page => { await page.click('[data-testid=\"create-user-submit-button\"]'); await page.waitForLoadState('networkidle', { timeout: 10000 }); }"

DUP_PATH=$(pwcli eval "window.location.pathname")
if ! echo "$DUP_PATH" | grep -q '"/create-user"'; then
  echo "[create-user] FAIL: should stay on /create-user after duplicate email error, got $DUP_PATH" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-wrong-redirect-on-duplicate.png"
  pwcli close
  exit 1
fi

DUP_ERROR=$(pwcli eval "document.querySelector('[data-testid=\"create-user-error-message\"]')?.textContent")
if echo "$DUP_ERROR" | grep -qw 'null\|undefined'; then
  echo "[create-user] FAIL: error message not shown after duplicate email" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-no-duplicate-error.png"
  pwcli close
  exit 1
fi
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-user-duplicate-email-error.png"

# Form should still be submittable (button not disabled)
BUTTON_AFTER_ERROR=$(pwcli eval "document.querySelector('[data-testid=\"create-user-submit-button\"]')?.disabled")
if echo "$BUTTON_AFTER_ERROR" | grep -qw 'true'; then
  echo "[create-user] FAIL: submit button should not be disabled after error" >&2
  pwcli close
  exit 1
fi

# ---------------------------------------------------------------------------
# Business Boundary: Name < 2 chars → button disabled
# ---------------------------------------------------------------------------

pwcli open "$E2E_BASE_URL/create-user"
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'A'); }"
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', 'valid@example.com'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'SecurePass123'); }"

SHORT_NAME_DISABLED=$(pwcli eval "document.querySelector('[data-testid=\"create-user-submit-button\"]')?.disabled")
if ! echo "$SHORT_NAME_DISABLED" | grep -qw 'true'; then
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
pwcli run-code "async page => { await page.fill('input[name=\"name\"]', 'Valid Name'); }"
pwcli run-code "async page => { await page.fill('input[name=\"email\"]', 'valid@example.com'); }"
pwcli run-code "async page => { await page.fill('input[name=\"password\"]', 'Short1'); }"

SHORT_PASS_DISABLED=$(pwcli eval "document.querySelector('[data-testid=\"create-user-submit-button\"]')?.disabled")
if ! echo "$SHORT_PASS_DISABLED" | grep -qw 'true'; then
  echo "[create-user] FAIL: button should be disabled with password < 8 chars" >&2
  pwcli screenshot --filename="$SCENARIO_ARTIFACTS/fail-short-password-not-disabled.png"
  pwcli close
  exit 1
fi
pwcli screenshot --filename="$SCENARIO_ARTIFACTS/create-user-password-too-short.png"

pwcli close
echo "[create-user] PASS: all acceptance criteria verified"
