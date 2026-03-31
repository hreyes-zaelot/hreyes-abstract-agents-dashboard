output "master_username" {
  value       = var.master_username
  sensitive   = true
  description = "The master username for Aurora"
}

output "master_password" {
  value       = random_password.master.result
  sensitive   = true
  description = "The auto-generated master password for Aurora"
}

output "db_credentials_secret_arn" {
  value       = aws_secretsmanager_secret.db_credentials.arn
  description = "ARN of the Secrets Manager secret storing Aurora credentials"
}

output "agent_credentials_secret_arn" {
  value       = aws_secretsmanager_secret.agent_credentials.arn
  description = "ARN of the agent credentials secret in Secrets Manager"
}
