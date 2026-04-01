## main.tf
- **Implementation:** main.tf
- **Summary:** VPC, subnets, gateways, and security groups for the platform
- **Dependencies:**
  - terraform/modules/vpc/variables.tf.ab

## outputs.tf
- **Implementation:** outputs.tf
- **Summary:** Export networking identifiers consumed by sibling modules
- **Dependencies:**
  - terraform/modules/vpc/main.tf.ab

## variables.tf
- **Implementation:** variables.tf
- **Summary:** Input variable declarations for the VPC module
- **Dependencies:** _none_
