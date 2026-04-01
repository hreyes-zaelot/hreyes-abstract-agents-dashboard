## main.tf
- **Implementation:** main.tf
- **Summary:** Single-instance RDS PostgreSQL database in private subnets
- **Dependencies:**
  - terraform/modules/rds/variables.tf.ab

## outputs.tf
- **Implementation:** outputs.tf
- **Summary:** Export RDS instance connection details for use in DATABASE_URL construction
- **Dependencies:**
  - terraform/modules/rds/main.tf.ab

## variables.tf
- **Implementation:** variables.tf
- **Summary:** Input variable declarations for the RDS PostgreSQL instance module
- **Dependencies:** _none_
