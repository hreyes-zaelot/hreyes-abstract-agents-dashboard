output "api_id" {
  value       = aws_api_gateway_rest_api.this.id
  description = "ID of the REST API"
}

output "api_execution_arn" {
  value       = aws_api_gateway_rest_api.this.execution_arn
  description = "Execution ARN of the REST API"
}

output "stage_invoke_url" {
  value       = aws_api_gateway_stage.this.invoke_url
  description = "Full invoke URL for the stage"
}

output "deployment_id" {
  value       = aws_api_gateway_deployment.this.id
  description = "ID of the current deployment"
}
