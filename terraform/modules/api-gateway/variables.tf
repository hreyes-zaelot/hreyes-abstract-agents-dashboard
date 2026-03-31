variable "project_name" {
  type        = string
  description = "Project identifier for resource naming and tagging"
}

variable "environment" {
  type        = string
  description = "Deployment stage (dev, prod)"
}

variable "api_name" {
  type        = string
  description = "Logical API name used in the REST API resource name"
}

variable "api_description" {
  type        = string
  default     = ""
  description = "Description for the REST API"
}

variable "stage_name" {
  type        = string
  description = "Deployment stage name (e.g., dev, prod). Appears in the invoke URL path"
}

variable "lambda_function_name" {
  type        = string
  description = "Name of the Lambda function for the permission resource"
}

variable "lambda_invoke_arn" {
  type        = string
  description = "Invoke ARN of the Lambda function for integration URI"
}

variable "lambda_function_arn" {
  type        = string
  description = "ARN of the Lambda function for the permission resource"
}
