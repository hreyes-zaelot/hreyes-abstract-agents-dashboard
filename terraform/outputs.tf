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

output "rds_endpoint" {
  value       = module.rds.endpoint
  description = "RDS instance endpoint (DNS hostname) for application connection"
}

output "rds_port" {
  value       = module.rds.port
  description = "RDS port (5432)"
}

output "db_credentials_secret_arn" {
  value       = module.secrets_manager.db_credentials_secret_arn
  description = "ARN of the Secrets Manager secret storing Aurora credentials"
}

# --- App Runner ---

output "backend_service_url" {
  value       = module.apprunner_backend["backend"].service_url
  description = "HTTPS URL of the backend App Runner service"
}

output "frontend_service_url" {
  value       = module.apprunner["frontend"].service_url
  description = "HTTPS URL of the frontend App Runner service"
}

output "backend_service_arn" {
  value       = module.apprunner_backend["backend"].service_arn
  description = "ARN of the backend App Runner service"
}

output "frontend_service_arn" {
  value       = module.apprunner["frontend"].service_arn
  description = "ARN of the frontend App Runner service"
}

# --- ECR ---

output "ecr_repository_url" {
  value       = module.ecr.repository_urls["agent"]
  description = "URL of the agent ECR repository"
}

# --- ECS ---

output "ecs_cluster_arn" {
  value       = module.ecs.cluster_arn
  description = "ARN of the ECS Fargate cluster"
}

# --- Lambda ---

output "lambda_function_arn" {
  value       = module.lambda.function_arn
  description = "ARN of the task-runner Lambda function"
}

# --- API Gateway ---

output "api_gateway_invoke_url" {
  value       = module.api_gateway.stage_invoke_url
  description = "Full invoke URL of the API Gateway stage"
}

# --- Secrets ---

output "agent_credentials_secret_arn" {
  value       = module.secrets_manager.agent_credentials_secret_arn
  description = "ARN of the agent credentials secret in Secrets Manager"
}
