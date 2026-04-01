## main.tf
- **Implementation:** main.tf
- **Summary:** ECS Fargate cluster and task definition for ephemeral agent tasks
- **Dependencies:**
  - terraform/modules/ecs/variables.tf.ab

## outputs.tf
- **Implementation:** outputs.tf
- **Summary:** Export ECS cluster and task definition identifiers
- **Dependencies:**
  - terraform/modules/ecs/main.tf.ab

## variables.tf
- **Implementation:** variables.tf
- **Summary:** Input variables for the ECS module
- **Dependencies:** _none_
