## __init__
- **Implementation:** __init__
- **Summary:** Package initialiser for the repositories layer
- **Dependencies:** _none_

## run_repository
- **Implementation:** run_repository
- **Summary:** Data access layer for Run and RunSpec models
- **Dependencies:**
  - api/src/models/run.ab
  - api/src/models/run_spec.ab
  - api/src/models/spec.ab
  - api/src/core/database.ab

## space_repository
- **Implementation:** space_repository
- **Summary:** Data access layer for Space and SpaceMember models
- **Dependencies:**
  - api/src/models/space.ab
  - api/src/core/database.ab

## spec_repository
- **Implementation:** spec_repository
- **Summary:** Data access layer for Spec model
- **Dependencies:**
  - api/src/models/spec.ab
  - api/src/core/database.ab
  - api/src/core/errors.ab

## user_repository
- **Implementation:** user_repository
- **Summary:** Data access layer for User model
- **Dependencies:**
  - api/src/models/user.ab
  - api/src/core/database.ab
