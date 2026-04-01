## main.tf
- **Implementation:** main.tf
- **Summary:** Lambda function for the task-runner with IAM execution role
- **Dependencies:**
  - terraform/modules/lambda/variables.tf.ab

## outputs.tf
- **Implementation:** outputs.tf
- **Summary:** Export Lambda function identifiers for API Gateway integration
- **Dependencies:**
  - terraform/modules/lambda/main.tf.ab

## variables.tf
- **Implementation:** variables.tf
- **Summary:** Input variables for the Lambda module
- **Dependencies:** _none_
