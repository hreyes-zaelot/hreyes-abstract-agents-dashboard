## main.tf
- **Implementation:** main.tf
- **Summary:** REST API Gateway with Lambda proxy integration
- **Dependencies:**
  - terraform/modules/api-gateway/variables.tf.ab

## outputs.tf
- **Implementation:** outputs.tf
- **Summary:** Export API Gateway identifiers and invoke URL
- **Dependencies:**
  - terraform/modules/api-gateway/main.tf.ab

## variables.tf
- **Implementation:** variables.tf
- **Summary:** Input variables for the API Gateway module
- **Dependencies:** _none_
