# --- Identity ---

variable "project_name" {
  type        = string
  description = "Used in instance identifier and subnet group names"
}

variable "environment" {
  type        = string
  description = "Appended to resource names for disambiguation"
}

# --- Networking ---

variable "private_subnet_ids" {
  type        = list(string)
  description = "Subnet IDs for the RDS DB subnet group. Must span at least 2 AZs"
}

variable "db_security_group_id" {
  type        = string
  description = "Security group ID to attach to the RDS instance (allows ingress from App Runner VPC connector SG on port 5432)"
}

# --- Credentials (from secrets-manager module, sensitive) ---

variable "master_username" {
  type        = string
  sensitive   = true
  description = "RDS master username"
}

variable "master_password" {
  type        = string
  sensitive   = true
  description = "Auto-generated password from the secrets-manager module. Never sourced from a tfvar"
}

# --- Instance Sizing ---

variable "db_instance_class" {
  type        = string
  description = "RDS instance class (e.g., db.t3.micro for dev, db.t3.medium for prod)"
}

variable "allocated_storage" {
  type        = number
  default     = 20
  description = "Initial storage allocation in GB"
}

variable "max_allocated_storage" {
  type        = number
  default     = 100
  description = "Maximum storage for autoscaling in GB"
}

# --- Lifecycle ---

variable "deletion_protection" {
  type        = bool
  description = "Whether to enable deletion protection (false for dev, true for prod)"
}

# --- Database ---

variable "database_name" {
  type        = string
  default     = "appdb"
  description = "Name of the initial database created in the RDS instance"
}
