resource "aws_apprunner_vpc_connector" "main" {
  count              = length(var.vpc_connector_subnet_ids) > 0 ? 1 : 0
  vpc_connector_name = "${var.project_name}-${var.environment}-${var.service_name}-vpc-connector"
  subnets            = var.vpc_connector_subnet_ids
  security_groups    = var.vpc_connector_security_group_ids

  tags = {
    Name    = "${var.project_name}-${var.environment}-${var.service_name}-vpc-connector"
    Service = var.service_name
  }
}

resource "aws_apprunner_auto_scaling_configuration_version" "main" {
  auto_scaling_configuration_name = "${var.project_name}-${var.environment}-${var.service_name}-scaling"
  min_size                        = var.min_size
  max_size                        = var.max_size
  max_concurrency                 = 100

  tags = {
    Name    = "${var.project_name}-${var.environment}-${var.service_name}-scaling"
    Service = var.service_name
  }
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
        }
      }
    }
  }

  instance_configuration {
    cpu    = var.cpu
    memory = var.memory
  }

  network_configuration {
    ingress_configuration {
      is_publicly_accessible = var.is_public
    }

    dynamic "egress_configuration" {
      for_each = length(var.vpc_connector_subnet_ids) > 0 ? [1] : []
      content {
        egress_type       = "VPC"
        vpc_connector_arn = aws_apprunner_vpc_connector.main[0].arn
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

  tags = {
    Name    = "${var.project_name}-${var.environment}-${var.service_name}"
    Service = var.service_name
  }
}
