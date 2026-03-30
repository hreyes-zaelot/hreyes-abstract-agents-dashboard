output "repository_urls" {
  value       = { for k, v in aws_ecr_repository.this : k => v.repository_url }
  description = "Map of repository name to repository URL"
}

output "repository_arns" {
  value       = { for k, v in aws_ecr_repository.this : k => v.arn }
  description = "Map of repository name to repository ARN"
}

output "repository_names" {
  value       = { for k, v in aws_ecr_repository.this : k => v.name }
  description = "Map of repository name to full repository name"
}
