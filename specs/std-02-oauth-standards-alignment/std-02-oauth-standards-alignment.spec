---
id: std-02-oauth-standards-alignment
sort: 100
depends_on: std-01-standards-alignment
---

# Spec: OAuth Standards Alignment

## Purpose

The OAuth technology skill has been added and the GitHub technology skill has been updated. This spec brings the existing OAuth and GitHub integration implementation into full conformance with the current standards.

## Scope

Review the frontend and backend OAuth flow — GitHub connect button, redirect URI construction, callback handling, token exchange, and credential storage — against the current `oauth` and `github` technology skill definitions. Identify any deviation from the documented conventions and update the implementation to match.

The technology skills are the single source of truth. Do not invent patterns — apply exactly what the skills prescribe.

## Acceptance Criteria

### AC1 — Full OAuth conformance

GIVEN the current `oauth` and `github` technology skills
WHEN the implementation is compared against them
THEN every file, pattern, and convention related to the OAuth flow matches the current standards
AND no deviations remain

### AC2 — GitHub callback routed through frontend

GIVEN the OAuth redirect URI points to the frontend (`/api/github/callback`)
WHEN GitHub redirects after authorization
THEN the frontend handles the callback, extracts `code` and `state` params, and forwards them to the backend API with the user's JWT token
AND the backend exchanges the code for an access token and stores the credentials

### AC3 — Environment variables loaded correctly

GIVEN `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` are defined in the backend `.env` file
WHEN the backend constructs the OAuth authorize URL or exchanges the code
THEN those values are read from the environment
AND the `.env` file is loaded via `python-dotenv` at startup

### AC4 — Existing behavior preserved

GIVEN the project has existing functionality
WHEN OAuth standards are applied
THEN all existing features continue to work as specified by their original specs
AND all existing tests pass
