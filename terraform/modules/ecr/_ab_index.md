## main.tf
- **Implementation:** main.tf
- **Summary:** ECR repository module for container image storage
- **Dependencies:**
  - terraform/modules/ecr/variables.tf.ab

## outputs.tf
- **Implementation:** outputs.tf
- **Summary:** Export ECR repository identifiers for use by other modules
- **Dependencies:**
  - terraform/modules/ecr/main.tf.ab

## variables.tf
- **Implementation:** variables.tf
- **Summary:** Input variables for the ECR module
- **Dependencies:** _none_
