# --- Lambda Execution Role ---

resource "aws_iam_role" "lambda_execution_role" {
  name = "${var.project_name}-${var.environment}-${var.function_name}-lambda-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          Service = "lambda.amazonaws.com"
        }
        Action = "sts:AssumeRole"
      }
    ]
  })

  tags = {
    Project     = var.project_name
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}

# --- Basic Execution Policy Attachment ---

resource "aws_iam_role_policy_attachment" "basic_execution" {
  role       = aws_iam_role.lambda_execution_role.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

# --- ECS RunTask Policy ---

resource "aws_iam_policy" "ecs_run_task" {
  name = "${var.project_name}-${var.environment}-${var.function_name}-ecs-policy"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = "ecs:RunTask"
        Resource = var.ecs_task_definition_arn
      },
      {
        Effect = "Allow"
        Action = "iam:PassRole"
        Resource = [
          var.ecs_task_execution_role_arn,
          var.ecs_task_role_arn
        ]
      }
    ]
  })
}

resource "aws_iam_role_policy_attachment" "ecs_run_task" {
  role       = aws_iam_role.lambda_execution_role.name
  policy_arn = aws_iam_policy.ecs_run_task.arn
}

# --- Lambda Function ---

resource "aws_lambda_function" "this" {
  function_name    = "${var.project_name}-${var.environment}-${var.function_name}"
  runtime          = var.runtime
  handler          = var.handler
  filename         = var.filename
  source_code_hash = var.source_code_hash
  role             = aws_iam_role.lambda_execution_role.arn
  memory_size      = var.memory_size
  timeout          = var.timeout

  environment {
    variables = var.environment_variables
  }

  tags = {
    Project     = var.project_name
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}
