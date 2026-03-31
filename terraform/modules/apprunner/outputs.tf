output "service_url" {
  value       = aws_apprunner_service.main.service_url
  description = "The HTTPS URL assigned to the App Runner service"
}

output "service_arn" {
  value       = aws_apprunner_service.main.arn
  description = "ARN of the App Runner service"
}

output "service_id" {
  value       = aws_apprunner_service.main.service_id
  description = "Unique service ID"
}

output "vpc_connector_arn" {
  value       = length(aws_apprunner_vpc_connector.main) > 0 ? aws_apprunner_vpc_connector.main[0].arn : null
  description = "ARN of the VPC connector created for this service"
}

output "instance_role_arn" {
  value       = try(aws_iam_role.instance[0].arn, "")
  description = "ARN of the IAM instance role when create_iam_roles is true, empty string otherwise"
}
