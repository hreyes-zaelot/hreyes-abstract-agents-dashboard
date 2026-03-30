# --- REST API ---

resource "aws_api_gateway_rest_api" "this" {
  name        = "${var.project_name}-${var.environment}-${var.api_name}"
  description = var.api_description

  tags = {
    Project     = var.project_name
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}

# --- API Resources ---

resource "aws_api_gateway_resource" "run" {
  rest_api_id = aws_api_gateway_rest_api.this.id
  parent_id   = aws_api_gateway_rest_api.this.root_resource_id
  path_part   = "run"
}

resource "aws_api_gateway_resource" "status_check" {
  rest_api_id = aws_api_gateway_rest_api.this.id
  parent_id   = aws_api_gateway_rest_api.this.root_resource_id
  path_part   = "status-check"
}

# --- Methods ---

resource "aws_api_gateway_method" "post_run" {
  rest_api_id   = aws_api_gateway_rest_api.this.id
  resource_id   = aws_api_gateway_resource.run.id
  http_method   = "POST"
  authorization = "NONE"
}

resource "aws_api_gateway_method" "get_status_check" {
  rest_api_id   = aws_api_gateway_rest_api.this.id
  resource_id   = aws_api_gateway_resource.status_check.id
  http_method   = "GET"
  authorization = "NONE"
}

# --- Integrations ---

resource "aws_api_gateway_integration" "post_run" {
  rest_api_id             = aws_api_gateway_rest_api.this.id
  resource_id             = aws_api_gateway_resource.run.id
  http_method             = aws_api_gateway_method.post_run.http_method
  type                    = "AWS_PROXY"
  integration_http_method = "POST"
  uri                     = var.lambda_invoke_arn
}

resource "aws_api_gateway_integration" "get_status_check" {
  rest_api_id             = aws_api_gateway_rest_api.this.id
  resource_id             = aws_api_gateway_resource.status_check.id
  http_method             = aws_api_gateway_method.get_status_check.http_method
  type                    = "AWS_PROXY"
  integration_http_method = "POST"
  uri                     = var.lambda_invoke_arn
}

# --- Deployment ---

resource "aws_api_gateway_deployment" "this" {
  rest_api_id = aws_api_gateway_rest_api.this.id

  triggers = {
    redeployment = sha1(jsonencode([
      aws_api_gateway_method.post_run,
      aws_api_gateway_method.get_status_check,
      aws_api_gateway_integration.post_run,
      aws_api_gateway_integration.get_status_check,
    ]))
  }

  lifecycle {
    create_before_destroy = true
  }

  depends_on = [
    aws_api_gateway_method.post_run,
    aws_api_gateway_method.get_status_check,
    aws_api_gateway_integration.post_run,
    aws_api_gateway_integration.get_status_check,
  ]
}

# --- Stage ---

resource "aws_api_gateway_stage" "this" {
  rest_api_id   = aws_api_gateway_rest_api.this.id
  deployment_id = aws_api_gateway_deployment.this.id
  stage_name    = var.stage_name

  tags = {
    Project     = var.project_name
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}

# --- Lambda Permission ---

resource "aws_lambda_permission" "api_gateway_invoke" {
  statement_id  = "AllowAPIGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = var.lambda_function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_api_gateway_rest_api.this.execution_arn}/*/*"
}
