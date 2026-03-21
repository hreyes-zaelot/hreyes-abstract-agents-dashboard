---
id: sp-14-fix-github-oauth-callback
sort: 100
title: Fix GitHub OAuth Callback — Remove JWT Requirement and Embed User ID in State
depends_on: std-01-standards-alignment
---

# Spec: Fix GitHub OAuth Callback

## Purpose

The GitHub OAuth callback endpoint (`GET /api/github/callback`) currently requires a JWT token via `@jwt_required()`. This always fails because the callback is a plain browser redirect from GitHub — there is no `Authorization` header. This spec fixes the callback to follow the OAuth convention documented in the Flask technology skill.

---

## Changes Required

### Backend — OAuth Callback Flow

#### 1. State Token Must Embed User ID

The `_make_state_token` function must produce a state value in the format `{user_id}:{hmac_signature}` so the callback can identify the user without a JWT.

The `_verify_state_token` function must parse the state to extract the `user_id`, verify the HMAC signature, and return the `user_id` if valid (or `None` if invalid).

#### 2. Remove `@jwt_required()` from Callback

The `GET /api/github/callback` endpoint must NOT use `@jwt_required()`. Instead, it must:

1. Read `code` and `state` from query parameters
2. Call `_verify_state_token(state)` to extract and validate the `user_id`
3. If the state is invalid or the user ID is not found, return 400
4. Exchange the code for an access token using the GitHub OAuth service
5. Fetch the GitHub username
6. Update the user record with the access token and username
7. Redirect the browser to `/settings` (HTTP 302)

#### 3. Connect Endpoint Unchanged

The `GET /api/github/connect` endpoint remains `@jwt_required()` — it generates the state token from the JWT identity and returns the authorization URL. No changes needed here beyond using the updated `_make_state_token` format.

---

## Acceptance Criteria

### AC1 — Callback succeeds without JWT

GIVEN I have initiated the GitHub OAuth flow from the Settings page
WHEN GitHub redirects my browser to `/api/github/callback?code=...&state=...`
THEN the callback processes successfully without requiring a JWT in the Authorization header
AND my GitHub access token and username are stored
AND I am redirected to `/settings`

### AC2 — Invalid state is rejected

GIVEN a request to `/api/github/callback` with a tampered or missing state parameter
THEN the endpoint returns 400 with an appropriate error message

### AC3 — Connect endpoint still requires JWT

GIVEN a request to `GET /api/github/connect` without a valid JWT
THEN the endpoint returns 401
