## main.tf
- **Implementation:** main.tf
- **Summary:** App Runner service with VPC connector, auto-scaling, health checks, and optional secrets injection
- **Dependencies:**
  - terraform/modules/apprunner/variables.tf.ab

## outputs.tf
- **Implementation:** outputs.tf
- **Summary:** Export App Runner service URL and ARN for cross-module wiring
- **Dependencies:**
  - terraform/modules/apprunner/main.tf.ab

## variables.tf
- **Implementation:** variables.tf
- **Summary:** Input variable declarations for the App Runner module (for_each pattern)
- **Dependencies:** _none_
