variable "project_name" {
  type        = string
  description = "Used in resource name prefixes and tags"
}

variable "environment" {
  type        = string
  description = "Deployment stage (dev or prod). Used in resource name prefixes and tags"
}

variable "vpc_cidr" {
  type        = string
  description = "CIDR block for the VPC"
}

variable "public_subnet_cidrs" {
  type        = list(string)
  description = "CIDRs for the 2 public subnets. Must have exactly 2 entries, one per AZ"
}

variable "private_subnet_cidrs" {
  type        = list(string)
  description = "CIDRs for the 2 private subnets (used by Aurora subnet group and App Runner VPC connectors). Must have exactly 2 entries, one per AZ"
}

variable "availability_zones" {
  type        = list(string)
  description = "The two AZs to distribute subnets across. Must have exactly 2 entries"
}
