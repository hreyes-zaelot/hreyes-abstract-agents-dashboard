## main.tf
- **Implementation:** main.tf
- **Summary:** App Runner service with VPC connector, auto-scaling, health checks, optional secrets injection, and optional S3 spec file access IAM policy
- **Dependencies:**
  - terraform/modules/apprunner/variables.tf.ab

## outputs.tf
- **Implementation:** outputs.tf
- **Summary:** Export App Runner service URL and ARN for cross-module wiring
- **Dependencies:**
  - terraform/modules/apprunner/main.tf.ab

## variables.tf
- **Implementation:** variables.tf
- **Summary:** Input variable declarations for the App Runner module including identity, source config, resources, networking, environment variables, secrets, and S3 access
- **Dependencies:** _none_
