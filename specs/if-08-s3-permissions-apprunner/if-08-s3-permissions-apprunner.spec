---
id: if-08-s3-permissions-apprunner
title: Add S3 Permissions to Backend App Runner IAM Role
sort: 117
depends_on: if-07-s3-bucket-terraform-config
---

# Spec: S3 Permissions for Backend App Runner Service

## Purpose

The backend App Runner service needs to upload and read spec files from the S3 bucket (`agentic-dashboard`). Currently, the IAM instance role only has Secrets Manager permissions. This spec adds S3 bucket permissions to the backend service's IAM role.

## Current Error

```
AccessDenied: User: arn:aws:sts::728362853791:assumed-role/abstract-agents-dev-backend-apprunner-instance-role/...
is not authorized to perform: s3:PutObject on resource:
arn:aws:s3:::agentic-dashboard/specs/...
```

The IAM role needs `s3:PutObject` and `s3:GetObject` actions on the S3 bucket.

---

## 0. Infrastructure Context

This spec builds on if-07-s3-bucket-terraform-config, which adds the S3_BUCKET_NAME environment variable to the backend service. This spec adds the **IAM permissions** allowing the backend service to actually read/write to `s3://agentic-dashboard/specs/{space_id}/*`.

---

## 1. Add S3 Bucket ARN Variable to App Runner Module

Update `terraform/modules/apprunner/variables.tf` (or `.ab`):

```hcl
variable "s3_bucket_arn" {
  type        = string
  default     = ""
  description = "S3 bucket ARN for spec file storage. Required only for backend service. Format: arn:aws:s3:::bucket-name"
}
```

**Properties:**
- Default empty string — optional for frontend service
- When provided, IAM policy will allow S3 access
- Only the backend service passes this value; frontend passes empty string

---

## 2. Add S3 IAM Policy to App Runner Module

Update `terraform/modules/apprunner/main.tf` (or `.ab`):

**New resource: `aws_iam_role_policy` for S3 access**
- Resource name: `s3_access`
- `count = var.create_iam_roles && var.s3_bucket_arn != "" ? 1 : 0`
  (Only for backend service)
- Name: `s3-spec-access`
- Role: `aws_iam_role.instance[0].id`
- Policy document (inline JSON):
  ```json
  {
    "Version": "2012-10-17",
    "Statement": [
      {
        "Effect": "Allow",
        "Action": [
          "s3:PutObject",
          "s3:GetObject",
          "s3:DeleteObject"
        ],
        "Resource": "${var.s3_bucket_arn}/specs/*"
      }
    ]
  }
  ```

**Permissions:**
- `s3:PutObject` — upload spec files to S3
- `s3:GetObject` — download spec files from S3
- `s3:DeleteObject` — clean up old spec versions if needed
- **Scoped to**: `{bucket_arn}/specs/*` (only spec files, not entire bucket)

---

## 3. Wire S3 Bucket ARN from Root Terraform

Update `terraform/main.tf` (or `.ab`) in the `apprunner_backend_services` local (this builds on if-07's environment variable injection):

**Add to backend service enrichment:**
```hcl
apprunner_backend_services = {
  for name, svc in var.apprunner_services : name => merge(svc, {
    environment_variables = merge(
      svc.environment_variables,
      {
        DATABASE_URL    = local.database_url
        CORS_ORIGINS    = "https://${module.apprunner["frontend"].service_url}"
        TASK_RUNNER_URL = module.api_gateway.stage_invoke_url
        S3_BUCKET_NAME  = var.s3_bucket_name  # From if-07
      }
    )
    s3_bucket_arn = "arn:aws:s3:::${var.s3_bucket_name}"  # NEW in if-08 - for IAM policy
    ...
  }) if name == "backend"
}
```

**Frontend service (no S3 access):**
```hcl
apprunner_frontend_services = {
  for name, svc in var.apprunner_services : name => merge(svc, {
    environment_variables = svc.environment_variables
    env_secrets           = {}
    create_iam_roles      = false
    secrets_arns          = []
    s3_bucket_arn         = ""  # Empty — no S3 access for frontend
  }) if name != "backend"
}
```

---

## 4. Acceptance Criteria

**App Runner module variables.tf:**
- `s3_bucket_arn` variable is declared with empty string default
- Description explains it is for S3 spec file storage

**App Runner module main.tf:**
- New `aws_iam_role_policy` named `s3_access` is created when `create_iam_roles = true` AND `s3_bucket_arn != ""`
- Policy allows `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject` on `{bucket_arn}/specs/*`
- Policy is scoped to `/specs/*` path only (not entire bucket)

**Root main.tf:**
- Backend service receives `s3_bucket_arn = "arn:aws:s3:::${var.s3_bucket_name}"` (where `var.s3_bucket_name` comes from if-07)
- Frontend service receives `s3_bucket_arn = ""`

**Deployment:**
- `terraform apply` succeeds
- Backend IAM role includes S3 policy with correct permissions
- Backend App Runner service can write to `s3://agentic-dashboard/specs/*`
- Error "AccessDenied on s3:PutObject" is resolved
- Logs show successful spec file uploads to S3
