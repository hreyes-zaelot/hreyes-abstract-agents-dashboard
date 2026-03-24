# --- Identity ---

variable "project_name" {
  type        = string
  description = "Used in cluster/instance identifier names"
}

variable "environment" {
  type        = string
  description = "Appended to resource names for disambiguation"
}

# --- Networking ---

variable "private_subnet_ids" {
  type        = list(string)
  description = "Subnet IDs for the Aurora DB subnet group. Must span at least 2 AZs"
}

variable "aurora_security_group_id" {
  type        = string
  description = "Security group ID to attach to the Aurora cluster (allows ingress from App Runner on port 5432)"
}

# --- Credentials ---

variable "master_username" {
  type        = string
  sensitive   = true
  description = "Aurora master username from the secrets-manager module"
}

variable "master_password" {
  type        = string
  sensitive   = true
  description = "Auto-generated password from the secrets-manager module"
}

# --- Capacity ---

variable "min_capacity" {
  type        = number
  description = "Serverless v2 minimum ACU (dev: 0.5, prod: 1.0)"
}

variable "max_capacity" {
  type        = number
  description = "Serverless v2 maximum ACU (dev: 2.0, prod: 16.0)"
}

# --- Lifecycle ---

variable "deletion_protection" {
  type        = bool
  description = "Whether to enable deletion protection on the Aurora cluster"
}

# --- Database ---

variable "database_name" {
  type        = string
  default     = "appdb"
  description = "Name of the initial database created in the Aurora cluster"
}
