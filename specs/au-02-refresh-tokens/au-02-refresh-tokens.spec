---
id: au-02-refresh-tokens
sort: 6
depends_on: au-01-login
---

# Spec: Refresh Tokens

## Purpose

Allow authenticated sessions to remain active automatically — without requiring the user to log in again after their session credentials expire.

---

## Session Credentials

WHEN a user successfully logs in

→ the system issues credentials that are stored in the client session

WHEN a user successfully creates an account

→ the system also issues credentials that are stored in the client session

---

## Silent Session Renewal

WHEN the user's session credentials expire
AND the user is still within their allowed session window

→ the system automatically renews the session in the background
→ any in-flight operation completes as expected
→ the user sees no interruption

The renewal flow is **fully transparent to the user**. No loading states, prompts, or redirects occur during a successful renewal.

---

## Session Expiry

WHEN the user's session can no longer be renewed

→ the session is cleared
→ the user is redirected to `/login`

---

## No User-Facing Controls

Session renewal has no user-facing UI. There are no buttons, notifications, or indicators related to this process.

---

## Acceptance Criteria

### AC1 — Session persists after credential expiry

GIVEN the user is logged in
AND their session credentials have expired
WHEN the application makes any request
THEN the session is renewed automatically
AND the request completes successfully
AND the user is not redirected or interrupted

### AC2 — Redirect to login when session cannot be renewed

GIVEN the user is logged in
AND their session can no longer be renewed
WHEN the application attempts to continue the session
THEN the session is cleared
AND the user is redirected to `/login`
