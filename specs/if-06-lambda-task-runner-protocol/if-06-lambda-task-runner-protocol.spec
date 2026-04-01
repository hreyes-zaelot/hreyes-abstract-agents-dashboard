---
id: if-06-lambda-task-runner-protocol
title: Fix Lambda Task Runner Protocol to Match Backend Request Format
sort: 115
depends_on: run-08-ecs-execution
---

# Spec: Lambda Task Runner Protocol Alignment

## Purpose

Align the Lambda task runner handler to accept and process the request format sent by the backend's `execute_run()` function. The backend sends `GIT_REPO`, `GITHUB_TOKEN`, `spec_ids`, and `SPEC_FILES`, but the Lambda handler currently expects `command` and `environment` fields. This spec updates both the backend request builder and the Lambda handler to parse the correct format and construct the appropriate ECS task launch command.

---

## 0. Backend Request Builder (ECS Mode Only)

Update `api/services/run_executor_service.py` `execute_run()` function's **ECS branch** to build SPEC_FILES:

**When calling Lambda (ECS mode), send:**
```json
{
  "GIT_REPO": "owner/repo",
  "GITHUB_TOKEN": "user_github_token",
  "spec_ids": "spec-id-1,spec-id-2,spec-id-3",
  "SPEC_FILES": "[\"s3://bucket/specs/spec-id-1.spec\", \"s3://bucket/specs/spec-id-2.spec\"]"
}
```

**Build SPEC_FILES only in ECS mode (when `task_runner_url` is set):**
1. Get the space ID from the run (run.space_id)
2. Get the S3 bucket name from `AppConfig.s3_bucket_name` (or env var `S3_BUCKET_NAME`)
3. For each spec_id in the run, construct the S3 path: `s3://{bucket}/specs/{space_id}/{spec_id}.spec`
4. Build JSON array as a string: `json.dumps([s3_path1, s3_path2, ...])`
5. Include in Lambda payload

**Example:** For space `ee5d0680-a45f-4407-9771-85bc9d3c9327` and spec `a3cae62d-f174-4a76-990f-3513664a583b`:
```
s3://agentic-dashboard/specs/ee5d0680-a45f-4407-9771-85bc9d3c9327/a3cae62d-f174-4a76-990f-3513664a583b.spec
```

**Local subprocess mode:** Unaffected — continues to write spec files to filesystem, no S3 paths needed.

---

## 1. Update Lambda Handler Request Parsing

Modify `terraform/lambda/index.py` to parse the backend's request format:

**Expected input from backend:**
```json
{
  "GIT_REPO": "owner/repo",
  "GITHUB_TOKEN": "user_github_token",
  "spec_ids": "spec-id-1,spec-id-2,spec-id-3",
  "SPEC_FILES": "[\"s3://bucket/specs/spec-id-1.spec\", \"s3://bucket/specs/spec-id-2.spec\"]"
}
```

**Validation:**
- `GIT_REPO` is required (return 400 if missing)
- `spec_ids` is required (return 400 if missing)
- `GITHUB_TOKEN` may be empty string (unauthenticated mode)
- `SPEC_FILES` is optional (may be omitted, empty string, or empty JSON array)

---

## 2. Build Architect Command

The ECS container's entrypoint (`entrypoint.sh`) automatically:
- Clones the repository using the `GIT_REPO` environment variable
- Authenticates with `GITHUB_TOKEN` for private repos
- Downloads spec files from S3 (if `SPEC_FILES` is provided)
- Executes the command passed as arguments

Lambda should construct only the architect execution command, not the git clone:

```bash
app_dir=$(basename {GIT_REPO})
python architect/main.py {app_dir} --auto --spec-id={spec_ids}
```

For example, if `GIT_REPO="owner/my-repo"`, then `app_dir="my-repo"`.

Pass this as the container command override using `/bin/bash -c`.

---

## 3. Environment Variables

Lambda passes to ECS task:
- `GIT_REPO`: Repository path (e.g., "owner/repo") — used by entrypoint.sh to clone
- `GITHUB_TOKEN`: GitHub token for private repo authentication
- `SPEC_FILES`: JSON array of S3 paths (e.g., `["s3://bucket/specs/id1.spec", ...]`) — entrypoint downloads these files before architect runs

Do NOT fetch or pass:
- `ANTHROPIC_API_KEY`: Already injected by ECS task definition via Secrets Manager

---

## 4. Error Handling

Return appropriate HTTP responses:
- **400** if `GIT_REPO` or `spec_ids` missing
- **500** if ECS `run_task()` fails
- **200** with task ARNs on success

---

## Acceptance Criteria

**Backend changes (`run_executor_service.py`):**
- In ECS mode (when `task_runner_url` is set), fetch specs by ID from database
- Build `SPEC_FILES` as JSON array of S3 paths: `["s3://bucket/specs/id1.spec", "s3://bucket/specs/id2.spec"]`
- Include `SPEC_FILES` in Lambda payload
- Local subprocess mode is unaffected (no S3 involvement)

**Lambda handler:**
- Parses `GIT_REPO`, `GITHUB_TOKEN`, `spec_ids`, `SPEC_FILES` from request body
- Validates required fields and returns 400 on missing `GIT_REPO` or `spec_ids`
- Extracts app directory name from `GIT_REPO` (e.g., "my-repo" from "owner/my-repo")
- Constructs architect command: `python architect/main.py {app_dir} --auto --spec-id={spec_ids}`
- Passes `GIT_REPO`, `GITHUB_TOKEN`, `SPEC_FILES` as environment variables to ECS
- Does NOT fetch or pass `ANTHROPIC_API_KEY` (injected by task definition)
- Calls `ecs.run_task()` with constructed command override
- Entrypoint script clones repository, downloads specs from S3, and authenticates with GITHUB_TOKEN
- Logging includes task ARNs and execution parameters
- Handler still responds to `/status-check` endpoint

---

## Notes

This change enables the ECS execution path configured in `run-08-ecs-execution`. The backend's `execute_run()` function dispatches to this Lambda when `TASK_RUNNER_URL` is set (deployed environment).

**Complete Flow:**
1. Backend's `execute_run()` builds request with `SPEC_FILES` list (ECS mode only)
2. Lambda receives request and passes all parameters to ECS
3. ECS launches container with environment variables (`GIT_REPO`, `GITHUB_TOKEN`, `SPEC_FILES`)
4. Container entrypoint (`entrypoint.sh`) runs:
   - Clones the repo using `GIT_REPO` and authenticates with `GITHUB_TOKEN`
   - Downloads spec files from S3 using `SPEC_FILES` paths
   - Executes the command: `python architect/main.py {app_dir} --auto --spec-id={spec_ids}`
5. Architect runs with spec files available locally and `ANTHROPIC_API_KEY` in environment

**Local development unaffected:** Subprocess mode writes specs to filesystem, doesn't use S3 or Lambda.

