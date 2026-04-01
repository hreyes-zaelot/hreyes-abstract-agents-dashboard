---
id: run-08-ecs-execution
title: Execute Runs via ECS with Local Subprocess Fallback
sort: 109
depends_on: if-05-github-redirect-uri
---

# Spec: Run Execution — ECS (Deployed) and Subprocess (Local)

## Purpose

Add dual-mode run execution to `run_executor_service.py`: when `TASK_RUNNER_URL` is configured (deployed environment), launch runs asynchronously via ECS + Lambda API; when `TASK_RUNNER_URL` is not set (local development), execute runs synchronously via subprocess. This allows developers to test the full pipeline locally without AWS infrastructure while supporting production ECS deployment.

---

## 1. Refactor `execute_run()` — Dual Mode Dispatch

Modify `api/services/run_executor_service.py` to check for `TASK_RUNNER_URL` at the start of `execute_run()`:

- **If `TASK_RUNNER_URL` is set (deployed):** Call the ECS task-runner Lambda endpoint with `GIT_REPO`, `GITHUB_TOKEN`, and `spec_ids` in the request payload. Mark the run as `queued` immediately.
- **If `TASK_RUNNER_URL` is NOT set (local):** Fall back to synchronous subprocess execution. Write `.spec` files locally, build the pipeline command, and launch via `subprocess.Popen()`.

Preserve ALL subprocess code paths (imports: `shlex`, `subprocess`). Do NOT remove the subprocess code; it remains the fallback for local development.

---

## 2. ECS Mode — Lambda Task Runner Integration

When `TASK_RUNNER_URL` is set, construct a request payload with:

```json
{
  "GIT_REPO": "owner/repo",
  "GITHUB_TOKEN": "user_github_token_or_empty",
  "spec_ids": "spec-1,spec-2,spec-3"
}
```

POST this to `{TASK_RUNNER_URL}/run` with a 30-second timeout. On success, transition the run to `queued` status. On failure, set status to `failed` and raise `BadRequestError`.

Progress tracking uses GitHub branch-based detection (existing `get_run_progress()` logic).

---

## 3. Local Mode — Subprocess Execution

When `TASK_RUNNER_URL` is NOT set, the existing subprocess execution path is used:

1. Transition run to `queued` status
2. Write `.spec` files to the solution directory
3. Build the pipeline command with environment activation and `--spec-id` parameters
4. Launch via `subprocess.Popen()` with shell execution
5. Transition run to `running` status
6. Log execution details

Developers can test the full pipeline locally with direct filesystem access to logs and state files.

---

## 4. Progress Tracking — Dual Path Support

- **ECS mode:** Continue using GitHub branch-based detection via `get_run_progress()` (reads branches, checks `pipeline_state.json`)
- **Local mode:** Use existing subprocess polling (reads local filesystem state files)

Both paths support the same `get_run_log()` interface.

---

## Acceptance Criteria

- Dual-mode dispatch logic is implemented in `execute_run()`
- In deployed environment (`TASK_RUNNER_URL` set): Execute button launches ECS task via Lambda, run transitions to `queued`
- In local environment (`TASK_RUNNER_URL` not set): Execute button launches subprocess, run transitions to `running`
- Subprocess execution code is fully preserved (not removed or disabled)
- GitHub branch-based progress tracking works in ECS mode
- Local filesystem-based progress tracking works in subprocess mode
- ECS task receives credentials from Secrets Manager (configured in if-04)
- Developers can run specs locally without AWS infrastructure
- Both execution paths are tested end-to-end
- Logging includes `mode=ecs` or `mode=subprocess` to distinguish execution paths

---

## Notes

This spec enables the dual-execution architecture described in if-05. The infrastructure (GITHUB_REDIRECT_URI configuration) supports both local and deployed modes, and this runtime change (dual-mode execute_run) allows developers to test locally while the deployed environment uses ECS for scalability.
