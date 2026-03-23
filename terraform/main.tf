locals {
  database_url = "postgresql://${module.secrets_manager.master_username}:${module.secrets_manager.master_password}@${module.rds_aurora.cluster_endpoint}:${module.rds_aurora.cluster_port}/${module.rds_aurora.database_name}"

  # Split services: backend is deployed first so frontend can reference its URL
  backend_services = {
    for name, svc in var.apprunner_services : name => merge(svc, {
      environment_variables = merge(
        svc.environment_variables,
        { DATABASE_URL = local.database_url }
      )
    }) if name == "backend"
  }

  backend_url = "https://${module.apprunner_backend["backend"].service_url}"

  non_backend_services = {
    for name, svc in var.apprunner_services : name => merge(svc, {
      environment_variables = merge(
        svc.environment_variables,
        name == "frontend" ? { NEXT_PUBLIC_API_URL = local.backend_url } : {}
      )
      build_command = name == "frontend" ? "export NEXT_PUBLIC_API_URL=${local.backend_url} && ${svc.build_command}" : svc.build_command
    }) if name != "backend"
  }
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

# --- RDS Aurora ---

module "rds_aurora" {
  source = "./modules/rds-aurora"

  project_name             = var.project_name
  environment              = var.environment
  private_subnet_ids       = module.vpc.private_subnet_ids
  aurora_security_group_id = module.vpc.aurora_security_group_id
  master_username          = module.secrets_manager.master_username
  master_password          = module.secrets_manager.master_password
  min_capacity             = var.aurora_min_capacity
  max_capacity             = var.aurora_max_capacity
  deletion_protection      = var.deletion_protection
}

# --- App Runner: Backend (deployed first so frontend can reference its URL) ---

module "apprunner_backend" {
  source   = "./modules/apprunner"
  for_each = local.backend_services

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
  vpc_connector_subnet_ids         = module.vpc.private_subnet_ids
  vpc_connector_security_group_ids = [module.vpc.apprunner_security_group_id]
  is_public                        = each.value.is_public
  environment_variables            = each.value.environment_variables

  depends_on = [module.rds_aurora]
}

# --- App Runner: Remaining services (frontend, etc.) ---

module "apprunner" {
  source   = "./modules/apprunner"
  for_each = local.non_backend_services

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
  vpc_connector_subnet_ids         = []
  vpc_connector_security_group_ids = []
  is_public                        = each.value.is_public
  environment_variables            = each.value.environment_variables

  depends_on = [module.rds_aurora, module.apprunner_backend]
}
