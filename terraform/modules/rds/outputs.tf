output "endpoint" {
  value       = aws_db_instance.main.address
  description = "RDS instance address (DNS hostname only, without port). Use this for DATABASE_URL construction"
}

output "port" {
  value       = aws_db_instance.main.port
  description = "Port the instance listens on (5432 for PostgreSQL)"
}

output "database_name" {
  value       = aws_db_instance.main.db_name
  description = "Name of the initial database"
}

output "instance_arn" {
  value       = aws_db_instance.main.arn
  description = "ARN of the RDS instance. Useful for IAM policies and root outputs"
}

output "instance_id" {
  value       = aws_db_instance.main.identifier
  description = "Instance identifier. Useful for CLI operations and debugging"
}
