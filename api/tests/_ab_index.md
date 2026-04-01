## conftest
- **Implementation:** conftest
- **Summary:** Pytest fixtures for the Flask API test suite
- **Dependencies:** _none_

## test_auth
- **Implementation:** test_auth
- **Summary:** Integration tests for authentication endpoints (login, register, refresh)
- **Dependencies:**
  - api/src/app.ab
  - api/src/models/user.ab

## test_github
- **Implementation:** test_github
- **Summary:** Integration tests for GitHub routes covering OAuth flow, repository operations, pipeline status, branch commits, and branch listing
- **Dependencies:**
  - api/src/api/github_routes.ab
  - api/src/services/github_service.ab
  - api/src/schemas/github.ab
  - api/src/core/config.ab
  - api/src/repositories/spec_repository.ab
  - api/src/models/spec.ab
  - api/src/models/space.ab
  - api/src/repositories/space_repository.ab

## test_health
- **Implementation:** test_health
- **Summary:** Smoke tests for the root and health endpoints
- **Dependencies:**
  - api/tests/conftest.ab

## test_run_executor
- **Implementation:** test_run_executor
- **Summary:** Unit tests for run_executor_service covering ECS mode (including SPEC_FILES S3 path construction), subprocess mode, validation, and logging
- **Dependencies:**
  - api/src/services/run_executor_service.ab
  - api/src/core/config.ab
  - api/src/repositories/run_repository.ab
  - api/src/repositories/spec_repository.ab
  - api/src/models/space.ab
  - api/src/core/errors.ab
  - api/tests/conftest.ab

## test_runs
- **Implementation:** test_runs
- **Summary:** Integration tests for run endpoints
- **Dependencies:**
  - api/src/api/run_routes.ab
  - api/src/models/run.ab
  - api/src/models/run_spec.ab
  - api/src/models/spec.ab

## test_spaces
- **Implementation:** test_spaces
- **Summary:** Integration tests for space endpoints
- **Dependencies:**
  - api/src/api/space_routes.ab
  - api/src/services/space_service.ab
  - api/src/repositories/space_repository.ab
  - api/src/schemas/space.ab

## test_specs
- **Implementation:** test_specs
- **Summary:** Integration tests for spec endpoints
- **Dependencies:**
  - api/src/api/spec_routes.ab
  - api/src/services/spec_service.ab
  - api/src/repositories/spec_repository.ab
  - api/src/schemas/spec.ab
  - api/src/core/config.ab
  - api/src/models/space.ab
  - api/src/repositories/space_repository.ab
  - api/src/repositories/run_repository.ab
