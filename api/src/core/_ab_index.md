## __init__
- **Implementation:** __init__
- **Summary:** Package marker for the core configuration and utilities sub-package
- **Dependencies:** _none_

## config
- **Implementation:** config
- **Summary:** Application configuration dataclass with environment variable loading, includes s3_bucket_name and task_runner_url for ECS mode dispatch
- **Dependencies:** _none_

## database
- **Implementation:** database
- **Summary:** SQLAlchemy database instance and Base declarative model with audit columns
- **Dependencies:** _none_

## errors
- **Implementation:** errors
- **Summary:** Custom domain exception classes for structured API error handling
- **Dependencies:** _none_
