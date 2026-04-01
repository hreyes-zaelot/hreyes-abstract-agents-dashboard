---
id: if-07-s3-bucket-terraform-config
title: Add S3_BUCKET_NAME Variable to Terraform for Backend Service
sort: 116
depends_on: if-06-lambda-task-runner-protocol
---

# Spec: S3 Bucket Terraform Configuration

## Purpose

Support the backend service's need for the S3 bucket name (as defined in if-06-lambda-task-runner-protocol). The backend constructs S3 paths for spec files in ECS task execution. This spec adds Terraform infrastructure-as-code support for the `S3_BUCKET_NAME` environment variable.

---

## 0. Backend Service S3 Usage (Context)

From if-06-lambda-task-runner-protocol, the backend service (in ECS mode) requires:
- **Environment variable**: `S3_BUCKET_NAME` (e.g., "agentic-dashboard")
- **Usage**: Construct S3 paths like `s3://{bucket}/specs/{space_id}/{spec_id}.spec`
- **Source**: Terraform-managed environment variable injected into the App Runner backend service

---

## 1. Update Terraform Variables

Add to `terraform/variables.tf` (or `terraform/variables.tf.ab`):

```hcl
variable "s3_bucket_name" {
  type        = string
  description = "S3 bucket name for storing and fetching spec files in ECS task execution (required by if-06-lambda-task-runner-protocol). Example: 'agentic-dashboard'."
}
```

**Properties:**
- No default value — must be supplied per environment via tfvars
- Required for all deployments (dev and prod)

---

## 2. Wire to Backend App Runner Service

Update `terraform/main.tf` (or `terraform/main.tf.ab`) in the `apprunner_backend_services` local block:

**Current enrichment (lines ~18-34):**
```hcl
apprunner_backend_services = {
  for name, svc in var.apprunner_services : name => merge(svc, {
    environment_variables = merge(
      svc.environment_variables,
      {
        DATABASE_URL    = local.database_url
        CORS_ORIGINS    = "https://${module.apprunner["frontend"].service_url}"
        TASK_RUNNER_URL = module.api_gateway.stage_invoke_url
      }
    )
    ...
  }) if name == "backend"
}
```

**Updated enrichment:**
```hcl
apprunner_backend_services = {
  for name, svc in var.apprunner_services : name => merge(svc, {
    environment_variables = merge(
      svc.environment_variables,
      {
        DATABASE_URL    = local.database_url
        CORS_ORIGINS    = "https://${module.apprunner["frontend"].service_url}"
        TASK_RUNNER_URL = module.api_gateway.stage_invoke_url
        S3_BUCKET_NAME  = var.s3_bucket_name
      }
    )
    ...
  }) if name == "backend"
}
```

**Result:** Backend App Runner service receives `S3_BUCKET_NAME` as an environment variable at deployment time.

---

## 3. Environment-Specific Values

### Development (dev.tfvars / dev.tfvars.ab)
```hcl
s3_bucket_name = "agentic-dashboard"
```

### Production (prod.tfvars / prod.tfvars.ab)
```hcl
s3_bucket_name = "agentic-dashboard-prod"  # Or actual prod bucket name
```

Both environments must define this value explicitly.

---

## 4. Acceptance Criteria

**Terraform variables:**
- `s3_bucket_name` variable is declared with no default (required)
- Description explains its use in ECS task execution and references if-06

**Terraform main.tf:**
- Backend service's `environment_variables` map includes `S3_BUCKET_NAME = var.s3_bucket_name`
- Wiring is in the `apprunner_backend_services` local, not the frontend-only local

**Environment files:**
- `environments/dev.tfvars` includes `s3_bucket_name = "agentic-dashboard"`
- `environments/prod.tfvars` includes `s3_bucket_name = "agentic-dashboard-prod"` (or appropriate prod value)
- Both values are strings without defaults

**Deployment:**
- `terraform apply` with valid dev/prod tfvars succeeds
- Backend App Runner service is created with `S3_BUCKET_NAME` environment variable visible in AWS Console
- Backend code can read `os.getenv("S3_BUCKET_NAME")` at runtime
