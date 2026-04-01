# --- Identity ---

variable "project_name" {
  type        = string
  description = "Used in service name and resource identifiers"
}

variable "environment" {
  type        = string
  description = "Appended to service and resource names"
}

variable "service_name" {
  type        = string
  description = "Key from the apprunner_services map (e.g., backend or frontend)"
}

# --- Source Configuration ---

variable "connection_arn" {
  type        = string
  sensitive   = true
  description = "ARN of the App Runner GitHub connection"
}

variable "repository_url" {
  type        = string
  description = "GitHub repository URL"
}

variable "source_directory" {
  type        = string
  default     = "/"
  description = "Sub-directory within the repo containing the service source"
}

variable "branch" {
  type        = string
  default     = "main"
  description = "Git branch to deploy from"
}

variable "runtime" {
  type        = string
  description = "App Runner managed runtime identifier (e.g., PYTHON_311, NODEJS_22)"
}

variable "build_command" {
  type        = string
  description = "Shell command to build the application"
}

variable "start_command" {
  type        = string
  description = "Shell command to start the application"
}

variable "port" {
  type        = number
  default     = 3000
  description = "Port the application listens on"
}

# --- Resources ---

variable "cpu" {
  type        = string
  default     = "1 vCPU"
  description = "CPU allocation"
}

variable "memory" {
  type        = string
  default     = "2 GB"
  description = "Memory allocation"
}

# --- Auto-Scaling ---

variable "min_size" {
  type        = number
  default     = 1
  description = "Minimum number of instances"
}

variable "max_size" {
  type        = number
  default     = 3
  description = "Maximum number of instances"
}

# --- Health Check ---

variable "health_check_path" {
  type        = string
  default     = "/"
  description = "HTTP path for health checks"
}

variable "health_check_interval" {
  type        = number
  default     = 10
  description = "Health check interval in seconds"
}

# --- Networking ---

variable "vpc_connector_subnet_ids" {
  type        = list(string)
  description = "Private subnet IDs for the VPC connector"
}

variable "vpc_connector_security_group_ids" {
  type        = list(string)
  description = "Security group IDs for the VPC connector"
}

variable "vpc_connector_arn" {
  type        = string
  default     = null
  description = "ARN of an existing VPC connector to reuse. When set, no new connector is created."
}

variable "is_public" {
  type        = bool
  default     = true
  description = "When true, the service is publicly accessible. When false, ingress is restricted to VPC connector only"
}

# --- Environment Variables ---

variable "environment_variables" {
  type        = map(string)
  default     = {}
  description = "Environment variables to inject into the service"
}

variable "env_secrets" {
  type        = map(string)
  default     = {}
  description = "Maps environment variable names to secret ARN references (ARN:json-key:: format) for runtime_environment_secrets"
}

variable "create_iam_roles" {
  type        = bool
  default     = false
  description = "Controls whether IAM instance role and policy are created"
}

variable "secrets_arns" {
  type        = list(string)
  default     = []
  description = "Secret ARNs for the IAM policy. Only used when create_iam_roles = true."
}

# --- S3 Access ---

variable "s3_bucket_arn" {
  type        = string
  default     = ""
  description = "S3 bucket ARN for spec file storage. Required only for backend service. When non-empty, an IAM policy granting S3 read/write access is created. Format: arn:aws:s3:::bucket-name."
}
