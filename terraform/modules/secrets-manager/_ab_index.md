## main.tf
- **Implementation:** main.tf
- **Summary:** Generate Aurora master password and store credentials in Secrets Manager; manage agent credentials secret
- **Dependencies:**
  - terraform/modules/secrets-manager/variables.tf.ab

## outputs.tf
- **Implementation:** outputs.tf
- **Summary:** Export credentials and secret ARN for consumption by sibling modules
- **Dependencies:**
  - terraform/modules/secrets-manager/main.tf.ab

## variables.tf
- **Implementation:** variables.tf
- **Summary:** Input variable declarations for the secrets-manager module
- **Dependencies:** _none_
