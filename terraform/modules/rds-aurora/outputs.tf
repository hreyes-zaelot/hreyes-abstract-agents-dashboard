output "cluster_endpoint" {
  value       = aws_rds_cluster.aurora.endpoint
  description = "Aurora writer endpoint (DNS hostname)"
}

output "cluster_reader_endpoint" {
  value       = aws_rds_cluster.aurora.reader_endpoint
  description = "Aurora reader endpoint"
}

output "cluster_port" {
  value       = aws_rds_cluster.aurora.port
  description = "Port the cluster listens on (5432 for PostgreSQL)"
}

output "database_name" {
  value       = aws_rds_cluster.aurora.database_name
  description = "Name of the initial database"
}

output "cluster_arn" {
  value       = aws_rds_cluster.aurora.arn
  description = "ARN of the Aurora cluster"
}

output "cluster_id" {
  value       = aws_rds_cluster.aurora.cluster_identifier
  description = "Cluster identifier"
}
