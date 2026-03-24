# --- Networking ---

output "vpc_id" {
  value       = module.vpc.vpc_id
  description = "ID of the created VPC"
}

output "private_subnet_ids" {
  value       = module.vpc.private_subnet_ids
  description = "IDs of the two private subnets"
}

output "public_subnet_ids" {
  value       = module.vpc.public_subnet_ids
  description = "IDs of the two public subnets"
}

# --- Database ---

output "rds_cluster_endpoint" {
  value       = module.rds_aurora.cluster_endpoint
  description = "Aurora writer endpoint for application connection"
}

output "rds_cluster_port" {
  value       = module.rds_aurora.cluster_port
  description = "Aurora port (5432)"
}

output "db_credentials_secret_arn" {
  value       = module.secrets_manager.db_credentials_secret_arn
  description = "ARN of the Secrets Manager secret storing Aurora credentials"
}

# --- App Runner ---

output "backend_service_url" {
  value       = module.apprunner_backend.backend.service_url
  description = "HTTPS URL of the backend App Runner service"
}

output "frontend_service_url" {
  value       = module.apprunner["frontend"].service_url
  description = "HTTPS URL of the frontend App Runner service"
}

output "backend_service_arn" {
  value       = module.apprunner_backend.backend.service_arn
  description = "ARN of the backend App Runner service"
}

output "frontend_service_arn" {
  value       = module.apprunner["frontend"].service_arn
  description = "ARN of the frontend App Runner service"
}
