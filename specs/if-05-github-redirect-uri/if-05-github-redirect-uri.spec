---
id: if-05-github-redirect-uri
title: Set GitHub OAuth Redirect URI for Deployed Backend
sort: 110
depends_on: if-04-agent-credentials-infra
---

# Spec: GitHub OAuth Redirect URI for Deployed Environment

## Purpose

Configure GitHub OAuth callback URL for the deployed App Runner environment. The backend can auto-detect `localhost:3000/api/github/callback` for local development, but must have an explicit `GITHUB_REDIRECT_URI` environment variable in the deployed environment to handle OAuth callbacks from the deployed frontend.

---

## 1. Backend OAuth Configuration — Support Dual Mode

Update the backend API code to support both deployed and local execution modes gracefully:

- **Deployed mode (GITHUB_REDIRECT_URI set):** Use the environment variable for OAuth callbacks
- **Local mode (GITHUB_REDIRECT_URI not set):** Default to `localhost:3000/api/github/callback`

The backend should check for the `GITHUB_REDIRECT_URI` environment variable at startup. If present, use it for OAuth callback configuration. If absent, fall back to the localhost default without raising errors.

---

## 2. Terraform Configuration — Backend Service Environment Variable

Add `GITHUB_REDIRECT_URI` environment variable to the backend App Runner service in `terraform/environments/dev.tfvars`:

```hcl
GITHUB_REDIRECT_URI = "https://gjukuz9rqd.us-east-1.awsapprunner.com/api/github/callback"
```

This value tells the backend OAuth handler where GitHub should redirect after user authorization in the deployed environment. The frontend URL will be dynamically set to match the deployed App Runner service URL.

---

## Acceptance Criteria

- Backend code supports `GITHUB_REDIRECT_URI` environment variable with fallback to `localhost:3000/api/github/callback`
- Backend does not raise errors when `GITHUB_REDIRECT_URI` is not set (local development mode)
- `GITHUB_REDIRECT_URI` environment variable is set in deployed App Runner service
- GitHub OAuth callback URL in deployed environment matches the deployed frontend service URL
- OAuth flow completes end-to-end in deployed environment without callback errors
- User can connect GitHub account via /settings page in deployed environment
- Local development continues to work when `GITHUB_REDIRECT_URI` env var is not set
- Code handles missing environment variable gracefully with fallback logic

---

## Notes

This infrastructure change enables the dual-execution mode (local vs. deployed) described in run-08. Local developers can run the backend without setting `GITHUB_REDIRECT_URI`, while the deployed environment explicitly configures it for the production App Runner URL.
