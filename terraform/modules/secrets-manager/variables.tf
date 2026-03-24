variable "project_name" {
  type        = string
  description = "Used in the secret name pattern {project_name}-db-password-{environment}"
}

variable "environment" {
  type        = string
  description = "Deployment stage appended to the secret name"
}

variable "master_username" {
  type        = string
  default     = "dbadmin"
  description = "Aurora master username stored alongside the generated password in the Secrets Manager JSON blob"
}
