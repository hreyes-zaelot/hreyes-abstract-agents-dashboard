## __init__
- **Implementation:** __init__
- **Summary:** Package marker for the API routing sub-package
- **Dependencies:** _none_

## auth_routes
- **Implementation:** auth_routes
- **Summary:** Flask Blueprint for authentication endpoints (login, register, refresh)
- **Dependencies:**
  - api/src/services/auth_service.ab
  - api/src/schemas/auth.ab

## github_routes
- **Implementation:** github_routes
- **Summary:** Flask blueprint for GitHub integration endpoints (OAuth, repository selection, pipeline status, branch commits, branch listing)
- **Dependencies:**
  - api/src/services/github_service.ab
  - api/src/schemas/github.ab
  - api/src/models/user.ab
  - api/src/repositories/spec_repository.ab
  - api/src/repositories/space_repository.ab

## routes
- **Implementation:** routes
- **Summary:** Main API blueprint that registers all sub-blueprints and the health endpoint
- **Dependencies:**
  - api/src/api/auth_routes.ab
  - api/src/api/spec_routes.ab
  - api/src/api/github_routes.ab
  - api/src/api/space_routes.ab
  - api/src/api/run_routes.ab

## run_routes
- **Implementation:** run_routes
- **Summary:** Flask Blueprint for run endpoints
- **Dependencies:**
  - api/src/services/run_service.ab
  - api/src/services/run_executor_service.ab
  - api/src/schemas/run.ab

## space_routes
- **Implementation:** space_routes
- **Summary:** Flask Blueprint for space endpoints (CRUD)
- **Dependencies:**
  - api/src/services/space_service.ab
  - api/src/schemas/space.ab

## spec_routes
- **Implementation:** spec_routes
- **Summary:** Flask Blueprint for spec endpoints (list, detail, create, update)
- **Dependencies:**
  - api/src/services/spec_service.ab
  - api/src/schemas/spec.ab
