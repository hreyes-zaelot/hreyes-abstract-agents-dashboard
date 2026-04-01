---
id: if-02-base-infra
sort: 20
depends_on: 3ea02323-59c9-4140-bb24-4b34f826682a
---

Deploy an API Gateway, Lambda, and ECS cluster infrastructure.

1. API Gateway (REST):
   - POST /run — triggers a task
   - GET /status-check — returns task status

2. Lambda:
   - Receives requests from the API Gateway
   - Triggers ECS tasks via RunTask API
   - Use a Terraform archive_file data source to zip the lambda source code before deploy


3. ECR Repository:
   - Stores the agent container image

4. ECS Cluster (Fargate):
   - Runs ephemeral task containers
   - Task definition references the ECR image
   - Use 728362853791.dkr.ecr.us-east-1.amazonaws.com/dev/agent image for initial deploy.

5. IAM Roles:
   - Lambda execution role with ECS RunTask permissions
   - ECS task execution role with ECR pull permissions
   - ECS task role with permissions for the agent workload

6. # Lambda task-runner Spec

## Purpose
The `task-runner` Lambda receives API Gateway requests and launches ECS Fargate tasks using `boto3` `ecs.run_task()`.

## Environment Variables (provided by Terraform)
- `ECS_CLUSTER_ARN` — ECS cluster to run tasks on
- `ECS_TASK_DEFINITION` — task definition family (e.g. `dev_agent-task`)
- `ECS_SUBNETS` — comma-separated private subnet IDs
- `ECS_SECURITY_GROUPS` — comma-separated security group IDs

## Routes

### `GET /status-check`
Return `{"status": "ok"}` with status 200.

### `POST /run`
Launch an ECS Fargate task. Request body (JSON):
- `command` (optional) — string or list of strings to override the container CMD
- `environment` (optional) — object of key/value pairs to inject as env vars

Call `ecs.run_task()` with:
- `launchType`: `FARGATE`
- `networkConfiguration`: use subnets and security groups from env vars, `assignPublicIp: DISABLED`
- `overrides.containerOverrides[0].name`: `"agent-task"`
- Apply `command` and `environment` overrides if provided

Return `{"message": "task launched", "taskArns": [...]}` on success.
Return `{"error": "..."}` with status 500 on failure.

## Constraints
- Runtime: Python 3.12
- Handler: `index.handler`
- File: `terraform/lambda/index.py` → zipped as `terraform/lambda/task-runner.zip`
- Only use `boto3` and standard library (no extra dependencies)
- Log all events and errors via `logging`