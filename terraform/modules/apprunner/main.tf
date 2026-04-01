locals {
  vpc_connector_name = substr("${var.project_name}-${var.environment}-${var.service_name}-vpc-connector", 0, 40)
  auto_scaling_name  = substr("${var.project_name}-${var.environment}-${var.service_name}-as", 0, 32)

  common_tags = {
    Project     = var.project_name
    Environment = var.environment
    ManagedBy   = "terraform"
    Service     = var.service_name
  }
  create_vpc_connector        = var.vpc_connector_arn == null && length(var.vpc_connector_subnet_ids) > 0
  effective_vpc_connector_arn = local.create_vpc_connector ? aws_apprunner_vpc_connector.main[0].arn : var.vpc_connector_arn
}

resource "aws_apprunner_vpc_connector" "main" {
  count              = local.create_vpc_connector ? 1 : 0
  vpc_connector_name = local.vpc_connector_name
  subnets            = var.vpc_connector_subnet_ids
  security_groups    = var.vpc_connector_security_group_ids

  tags = merge(local.common_tags, {
    Name = local.vpc_connector_name
  })
}

# --- IAM Instance Role (conditional) ---

resource "aws_iam_role" "instance" {
  count = var.create_iam_roles ? 1 : 0

  name = "${var.project_name}-${var.environment}-${var.service_name}-apprunner-instance-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          Service = "tasks.apprunner.amazonaws.com"
        }
        Action = "sts:AssumeRole"
      }
    ]
  })

  tags = merge(local.common_tags, {
    Name = "${var.project_name}-${var.environment}-${var.service_name}-apprunner-instance-role"
  })
}

resource "aws_iam_role_policy" "secrets_access" {
  count = var.create_iam_roles ? 1 : 0

  name = "secrets-access"
  role = aws_iam_role.instance[0].id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = "secretsmanager:GetSecretValue"
        Resource = var.secrets_arns
      }
    ]
  })
}

resource "aws_iam_role_policy" "s3_access" {
  count = var.create_iam_roles && var.s3_bucket_arn != "" ? 1 : 0

  name = "s3-spec-access"
  role = aws_iam_role.instance[0].id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"]
        Resource = "${var.s3_bucket_arn}/specs/*"
      }
    ]
  })
}

resource "aws_apprunner_auto_scaling_configuration_version" "main" {
  auto_scaling_configuration_name = local.auto_scaling_name
  min_size                        = var.min_size
  max_size                        = var.max_size
  max_concurrency                 = 100

  tags = merge(local.common_tags, {
    Name = local.auto_scaling_name
  })
}

resource "aws_apprunner_service" "main" {
  service_name = "${var.project_name}-${var.environment}-${var.service_name}"

  source_configuration {
    authentication_configuration {
      connection_arn = var.connection_arn
    }

    auto_deployments_enabled = true

    code_repository {
      repository_url = var.repository_url

      source_code_version {
        type  = "BRANCH"
        value = var.branch
      }

      source_directory = var.source_directory

      code_configuration {
        configuration_source = "API"

        code_configuration_values {
          runtime                       = var.runtime
          build_command                 = var.build_command
          start_command                 = var.start_command
          port                          = tostring(var.port)
          runtime_environment_variables = var.environment_variables
          runtime_environment_secrets   = var.env_secrets
        }
      }
    }
  }

  instance_configuration {
    cpu               = var.cpu
    memory            = var.memory
    instance_role_arn = var.create_iam_roles ? aws_iam_role.instance[0].arn : null
  }

  network_configuration {
    ingress_configuration {
      is_publicly_accessible = var.is_public
    }

    dynamic "egress_configuration" {
      for_each = local.effective_vpc_connector_arn != null ? [1] : []
      content {
        egress_type       = "VPC"
        vpc_connector_arn = local.effective_vpc_connector_arn
      }
    }
  }

  health_check_configuration {
    protocol            = "HTTP"
    path                = var.health_check_path
    interval            = var.health_check_interval
    timeout             = 5
    healthy_threshold   = 1
    unhealthy_threshold = 5
  }

  auto_scaling_configuration_arn = aws_apprunner_auto_scaling_configuration_version.main.arn

  tags = merge(local.common_tags, {
    Name = "${var.project_name}-${var.environment}-${var.service_name}"
  })
}
