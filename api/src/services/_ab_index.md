## __init__
- **Implementation:** __init__
- **Summary:** Package initialiser for the services (business logic) layer
- **Dependencies:** _none_

## auth_service
- **Implementation:** auth_service
- **Summary:** Business logic for authentication (login, register, refresh)
- **Dependencies:**
  - api/src/repositories/user_repository.ab
  - api/src/schemas/auth.ab
  - api/src/core/errors.ab

## github_service
- **Implementation:** github_service
- **Summary:** Service encapsulating all GitHub API interaction for OAuth, repository listing, pipeline status, branch commit retrieval, branch listing, and branch existence checking
- **Dependencies:** _none_

## run_executor_service
- **Implementation:** run_executor_service
- **Summary:** Handles run execution lifecycle with dual-mode dispatch (ECS via Lambda API Gateway or subprocess for local dev), builds SPEC_FILES S3 paths in ECS mode, file writing, pipeline invocation, progress tracking
- **Dependencies:**
  - api/src/repositories/run_repository.ab
  - api/src/repositories/spec_repository.ab
  - api/src/models/space.ab
  - api/src/services/github_service.ab
  - api/src/core/config.ab
  - api/src/core/errors.ab

## run_service
- **Implementation:** run_service
- **Summary:** Business logic for run CRUD operations
- **Dependencies:**
  - api/src/repositories/run_repository.ab
  - api/src/repositories/spec_repository.ab
  - api/src/schemas/run.ab
  - api/src/core/errors.ab

## space_service
- **Implementation:** space_service
- **Summary:** Business logic for Space operations
- **Dependencies:**
  - api/src/repositories/space_repository.ab
  - api/src/schemas/space.ab
  - api/src/core/errors.ab

## spec_service
- **Implementation:** spec_service
- **Summary:** Business logic for spec operations including DB record creation
- **Dependencies:**
  - api/src/repositories/spec_repository.ab
  - api/src/repositories/run_repository.ab
  - api/src/schemas/spec.ab
  - api/src/core/errors.ab
