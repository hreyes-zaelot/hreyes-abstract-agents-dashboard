locals {
  database_url = "postgresql://${module.secrets_manager.master_username}:${module.secrets_manager.master_password}@${module.rds.endpoint}:${module.rds.port}/${module.rds.database_name}"

  # Frontend services: no cross-service URL references to avoid cycle
  apprunner_frontend_services = {
    for name, svc in var.apprunner_services : name => merge(svc, {
      environment_variables = svc.environment_variables
      env_secrets           = {}
      create_iam_roles      = false
      secrets_arns          = []
      s3_bucket_arn         = ""
    }) if name != "backend"
  }

  # Backend service: references module.apprunner (frontend) outputs — kept
  # separate from apprunner_frontend_services to avoid a for_each cycle
  apprunner_backend_services = {
    for name, svc in var.apprunner_services : name => merge(svc, {
      environment_variables = merge(
        svc.environment_variables,
        {
          DATABASE_URL        = local.database_url
          CORS_ORIGINS        = "https://${module.apprunner["frontend"].service_url}"
          GITHUB_REDIRECT_URI = "https://${module.apprunner["frontend"].service_url}/api/github/callback"
          TASK_RUNNER_URL     = module.api_gateway.stage_invoke_url
          S3_BUCKET_NAME      = var.s3_bucket_name
        }
      )
      env_secrets = {
        GITHUB_CLIENT_ID     = "${module.secrets_manager.agent_credentials_secret_arn}:GITHUB_CLIENT_ID::"
        GITHUB_CLIENT_SECRET = "${module.secrets_manager.agent_credentials_secret_arn}:GITHUB_CLIENT_SECRET::"
        ANTHROPIC_API_KEY    = "${module.secrets_manager.agent_credentials_secret_arn}:ANTHROPIC_API_KEY::"
      }
      create_iam_roles = true
      secrets_arns     = [module.secrets_manager.agent_credentials_secret_arn]
      s3_bucket_arn    = "arn:aws:s3:::${var.s3_bucket_name}"
    }) if name == "backend"
  }
}

# --- Data Sources ---

data "archive_file" "lambda_task_runner" {
  type        = "zip"
  source_file = "${path.module}/lambda/index.py"
  output_path = "${path.module}/lambda/task-runner.zip"
}

# --- VPC ---

module "vpc" {
  source = "./modules/vpc"

  project_name         = var.project_name
  environment          = var.environment
  vpc_cidr             = var.vpc_cidr
  public_subnet_cidrs  = var.public_subnet_cidrs
  private_subnet_cidrs = var.private_subnet_cidrs
  availability_zones   = var.availability_zones
}

# --- Secrets Manager ---

module "secrets_manager" {
  source = "./modules/secrets-manager"

  project_name    = var.project_name
  environment     = var.environment
  master_username = var.master_username
}

# --- RDS PostgreSQL ---

module "rds" {
  source = "./modules/rds"

  project_name          = var.project_name
  environment           = var.environment
  private_subnet_ids    = module.vpc.private_subnet_ids
  db_security_group_id  = module.vpc.aurora_security_group_id
  master_username       = module.secrets_manager.master_username
  master_password       = module.secrets_manager.master_password
  db_instance_class     = var.db_instance_class
  allocated_storage     = var.db_allocated_storage
  max_allocated_storage = var.db_max_allocated_storage
  deletion_protection   = var.deletion_protection
}

# --- Shared App Runner VPC Connector ---

resource "aws_apprunner_vpc_connector" "shared" {
  vpc_connector_name = substr("${var.project_name}-${var.environment}-shared-vpcc", 0, 40)
  subnets            = module.vpc.private_subnet_ids
  security_groups    = [module.vpc.apprunner_security_group_id]

  tags = {
    Name        = substr("${var.project_name}-${var.environment}-backend-vpcc", 0, 40)
    Environment = var.environment
  }

  depends_on = [module.vpc]
}

# --- App Runner ---

module "apprunner" {
  for_each = local.apprunner_frontend_services
  source   = "./modules/apprunner"

  project_name                     = var.project_name
  environment                      = var.environment
  service_name                     = each.key
  connection_arn                   = var.apprunner_connection_arn
  repository_url                   = each.value.repository_url
  source_directory                 = each.value.source_directory
  branch                           = each.value.branch
  runtime                          = each.value.runtime
  build_command                    = each.value.build_command
  start_command                    = each.value.start_command
  port                             = each.value.port
  cpu                              = each.value.cpu
  memory                           = each.value.memory
  min_size                         = each.value.min_size
  max_size                         = each.value.max_size
  health_check_path                = each.value.health_check_path
  health_check_interval            = each.value.health_check_interval
  vpc_connector_arn                = aws_apprunner_vpc_connector.shared.arn
  vpc_connector_subnet_ids         = []
  vpc_connector_security_group_ids = []
  is_public                        = each.value.is_public
  environment_variables            = each.value.environment_variables
  env_secrets                      = each.value.env_secrets
  create_iam_roles                 = each.value.create_iam_roles
  secrets_arns                     = each.value.secrets_arns
  s3_bucket_arn                    = each.value.s3_bucket_arn

  depends_on = [module.rds]
}

module "apprunner_backend" {
  for_each = local.apprunner_backend_services
  source   = "./modules/apprunner"

  project_name                     = var.project_name
  environment                      = var.environment
  service_name                     = each.key
  connection_arn                   = var.apprunner_connection_arn
  repository_url                   = each.value.repository_url
  source_directory                 = each.value.source_directory
  branch                           = each.value.branch
  runtime                          = each.value.runtime
  build_command                    = each.value.build_command
  start_command                    = each.value.start_command
  port                             = each.value.port
  cpu                              = each.value.cpu
  memory                           = each.value.memory
  min_size                         = each.value.min_size
  max_size                         = each.value.max_size
  health_check_path                = each.value.health_check_path
  health_check_interval            = each.value.health_check_interval
  vpc_connector_arn                = aws_apprunner_vpc_connector.shared.arn
  vpc_connector_subnet_ids         = []
  vpc_connector_security_group_ids = []
  is_public                        = each.value.is_public
  environment_variables            = each.value.environment_variables
  env_secrets                      = each.value.env_secrets
  create_iam_roles                 = each.value.create_iam_roles
  secrets_arns                     = each.value.secrets_arns
  s3_bucket_arn                    = each.value.s3_bucket_arn

  depends_on = [module.apprunner, module.rds]
}

# --- ECR ---

module "ecr" {
  source = "./modules/ecr"

  project_name = var.project_name
  environment  = var.environment
  repositories = { agent = { force_delete = true } }
}

# --- ECS ---

module "ecs" {
  source = "./modules/ecs"

  project_name                 = var.project_name
  environment                  = var.environment
  container_image              = var.ecs_container_image
  task_cpu                     = var.ecs_task_cpu
  task_memory                  = var.ecs_task_memory
  agent_credentials_secret_arn = module.secrets_manager.agent_credentials_secret_arn
}

# --- Lambda ---

module "lambda" {
  source = "./modules/lambda"

  project_name     = var.project_name
  environment      = var.environment
  function_name    = "task-runner"
  filename         = data.archive_file.lambda_task_runner.output_path
  source_code_hash = data.archive_file.lambda_task_runner.output_base64sha256
  memory_size      = var.lambda_memory_size
  timeout          = var.lambda_timeout
  environment_variables = {
    ECS_CLUSTER_ARN     = module.ecs.cluster_arn
    ECS_TASK_DEFINITION = module.ecs.task_definition_family
    ECS_SUBNETS         = join(",", module.vpc.private_subnet_ids)
    ECS_SECURITY_GROUPS = join(",", [module.vpc.ecs_security_group_id])
  }
  ecs_task_definition_arn     = module.ecs.task_definition_arn
  ecs_task_execution_role_arn = module.ecs.task_execution_role_arn
  ecs_task_role_arn           = module.ecs.task_role_arn
}

# --- API Gateway ---

module "api_gateway" {
  source = "./modules/api-gateway"

  project_name        = var.project_name
  environment         = var.environment
  api_name            = "task-runner-api"
  api_description     = "Task runner API Gateway"
  stage_name          = var.api_gateway_stage_name
  lambda_invoke_arn   = module.lambda.invoke_arn
  lambda_function_arn = module.lambda.function_arn
}
