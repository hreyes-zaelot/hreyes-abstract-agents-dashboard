variable "project_name" {
  type        = string
  description = "Project identifier for resource naming and tagging"
}

variable "environment" {
  type        = string
  description = "Deployment stage (dev, prod)"
}

variable "container_image" {
  type        = string
  default     = "728362853791.dkr.ecr.us-east-1.amazonaws.com/dev/agent"
  description = "ECR image URI for the agent task definition"
}

variable "task_cpu" {
  type        = string
  default     = "256"
  description = "Fargate task CPU units"
}

variable "task_memory" {
  type        = string
  default     = "512"
  description = "Fargate task memory in MiB"
}

variable "log_retention_days" {
  type        = number
  default     = 14
  description = "CloudWatch log group retention period in days"
}

variable "private_subnet_ids" {
  type        = list(string)
  description = "Private subnet IDs for task networking."
}

variable "ecs_security_group_ids" {
  type        = list(string)
  description = "Security group IDs for ECS tasks."
}

variable "agent_credentials_secret_arn" {
  type        = string
  description = "ARN of the agent credentials secret in Secrets Manager. Used to inject ANTHROPIC_API_KEY into the container definition."
}
