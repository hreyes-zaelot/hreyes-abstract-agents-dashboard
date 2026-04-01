## .terraform.lock
- **Implementation:** .terraform.lock
- **Summary:** Terraform dependency lock file pinning the exact provider version and integrity hashes
- **Dependencies:** _none_

## env.example
- **Implementation:** env.example
- **Summary:** Template for operator-specific environment variables used by Terraform; copied to .env before running commands
- **Dependencies:** _none_

## main.tf
- **Implementation:** main.tf
- **Summary:** Root orchestration — calls all modules and wires their outputs together
- **Dependencies:**
  - terraform/variables.tf.ab
  - terraform/modules/vpc/main.tf.ab
  - terraform/modules/secrets-manager/main.tf.ab
  - terraform/modules/rds/main.tf.ab
  - terraform/modules/apprunner/main.tf.ab
  - terraform/modules/ecr/main.tf.ab
  - terraform/modules/ecs/main.tf.ab
  - terraform/modules/lambda/main.tf.ab
  - terraform/modules/api-gateway/main.tf.ab

## outputs.tf
- **Implementation:** outputs.tf
- **Summary:** Root-level outputs exposing key infrastructure values after apply
- **Dependencies:**
  - terraform/main.tf.ab
  - terraform/modules/vpc/outputs.tf.ab
  - terraform/modules/rds/outputs.tf.ab
  - terraform/modules/apprunner/outputs.tf.ab
  - terraform/modules/secrets-manager/outputs.tf.ab
  - terraform/modules/ecr/outputs.tf.ab
  - terraform/modules/ecs/outputs.tf.ab
  - terraform/modules/lambda/outputs.tf.ab
  - terraform/modules/api-gateway/outputs.tf.ab

## providers.tf
- **Implementation:** providers.tf
- **Summary:** Declare required providers and their version constraints
- **Dependencies:** _none_

## tflint
- **Implementation:** tflint
- **Summary:** TFLint configuration enabling the AWS ruleset plugin for Terraform linting
- **Dependencies:** _none_

## tfplan
- **Implementation:** tfplan
- **Summary:** Binary Terraform execution plan artifact capturing planned infrastructure changes
- **Dependencies:**
  - terraform/main.tf.ab
  - terraform/variables.tf.ab
  - terraform/providers.tf.ab

## variables.tf
- **Implementation:** variables.tf
- **Summary:** Root-level variable declarations for the full-stack infrastructure
- **Dependencies:** _none_

---

## Subdirectories
- [backends/](backends/_ab_index.md) — Code in backends
- [environments/](environments/_ab_index.md) — Code in environments
- [lambda/](lambda/_ab_index.md) — Code in lambda
- [modules/](modules/_ab_index.md) — Code in modules
