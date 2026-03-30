variable "project_name" {
  type        = string
  description = "Project identifier for resource naming and tagging"
}

variable "environment" {
  type        = string
  description = "Deployment stage (dev, prod)"
}

variable "function_name" {
  type        = string
  description = "Logical function name (e.g., task-runner). Used in resource naming"
}

variable "runtime" {
  type        = string
  default     = "python3.12"
  description = "Lambda runtime identifier"
}

variable "handler" {
  type        = string
  default     = "index.handler"
  description = "Lambda handler entry point"
}

variable "filename" {
  type        = string
  description = "Path to the deployment zip file"
}

variable "source_code_hash" {
  type        = string
  description = "Base64-encoded SHA256 hash of the zip file for change detection"
}

variable "memory_size" {
  type        = number
  default     = 128
  description = "Lambda memory allocation in MB"
}

variable "timeout" {
  type        = number
  default     = 30
  description = "Lambda execution timeout in seconds"
}

variable "environment_variables" {
  type        = map(string)
  description = "Environment variables to set on the Lambda function"
}

variable "ecs_task_definition_arn" {
  type        = string
  description = "ARN of the ECS task definition for IAM policy scoping"
}

variable "ecs_task_execution_role_arn" {
  type        = string
  description = "ARN of the ECS task execution role for iam:PassRole"
}

variable "ecs_task_role_arn" {
  type        = string
  description = "ARN of the ECS task role for iam:PassRole"
}
