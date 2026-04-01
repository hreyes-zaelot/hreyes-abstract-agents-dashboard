---
id: if-04-agent-credentials-infra
title: Agent Credentials in Secrets Manager
sort: 107
depends_on: if-03-base-infra
---

# Spec: Agent Credentials in Secrets Manager

## Purpose

Store GitHub OAuth and Anthropic API credentials in AWS Secrets Manager and inject them into the backend App Runner service as environment variables. No backend or frontend code changes — App Runner resolves secret references at startup.

Reference implementation: `architect/templates/terraform-aws/` (commits 6a3293d, f0ffd98, 1475201).

---

## 1. Secrets Manager — New Agent Credentials Secret

Add a secret to the secrets-manager module containing three keys: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `ANTHROPIC_API_KEY`. Use placeholder values with `ignore_changes` on `secret_string` so Terraform never overwrites manually-set values.

Export the secret ARN as a module output.

---

## 2. App Runner Module — Secrets Support

- Add `env_secrets` variable (map of secret ARN references) and pass it as `runtime_environment_secrets` in the service configuration
- Add `create_iam_roles` and `secrets_arns` variables
- When `create_iam_roles` is true, create an IAM instance role with `secretsmanager:GetSecretValue` scoped to `secrets_arns`, and attach it to the App Runner service

---

## 3. Main Terraform — Wire Backend Secrets

For the backend service only, map each credential key from the agent credentials secret ARN using the `ARN:json-key::` format:

- `GITHUB_CLIENT_ID`
- `GITHUB_CLIENT_SECRET`
- `ANTHROPIC_API_KEY`

Pass `create_iam_roles = true` and the secret ARN to the backend apprunner module only. The frontend must NOT have `create_iam_roles` or `secrets_arns` — it does not need access to any secrets.

---

## 4. ECS — Inject ANTHROPIC_API_KEY into Agent Container

The ECS agent container needs `ANTHROPIC_API_KEY` from the agent credentials secret. Pass it as a secret in the container definition so ECS resolves it at startup. The execution role also needs `secretsmanager:GetSecretValue` permission on the agent credentials secret ARN.

---

## Acceptance Criteria

- The agent credentials secret exists in Secrets Manager after apply
- The backend App Runner service receives `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and `ANTHROPIC_API_KEY` as environment variables
- The ECS agent container receives `ANTHROPIC_API_KEY` as an environment variable
- The frontend has no IAM role and no access to secrets
- Existing infrastructure (DB, frontend) is not disrupted

---

## Notes

- After apply, set real values via CLI before the app can use them:
  ```
  aws secretsmanager put-secret-value \
    --secret-id "<secret-name>" \
    --secret-string '{"GITHUB_CLIENT_ID":"...","GITHUB_CLIENT_SECRET":"...","ANTHROPIC_API_KEY":"..."}'
  ```
- Only the backend needs these secrets, not the frontend
