project_name = "abstract-agents"
environment  = "prod"
aws_region   = "us-east-1"

vpc_cidr             = "10.10.0.0/16"
public_subnet_cidrs  = ["10.10.1.0/24", "10.10.2.0/24"]
private_subnet_cidrs = ["10.10.10.0/24", "10.10.11.0/24"]
availability_zones   = ["us-east-1a", "us-east-1b"]

master_username          = "dbadmin"
db_instance_class        = "db.t3.medium"
db_allocated_storage     = 50
db_max_allocated_storage = 200
deletion_protection      = true

ecs_task_cpu        = "1024"
ecs_task_memory     = "2048"
ecs_container_image = "728362853791.dkr.ecr.us-east-1.amazonaws.com/dev/agent"

api_gateway_stage_name = "prod"

s3_bucket_name = "agentic-dashboard-prod"

apprunner_services = {
  backend = {
    repository_url        = "https://github.com/hreyes-zaelot/abstract-agents-dashboard.git"
    source_directory      = "api/"
    branch                = "main"
    runtime               = "PYTHON_311"
    build_command         = "pip3 install ."
    start_command         = "python3 main.py"
    port                  = 5000
    cpu                   = "1 vCPU"
    memory                = "2 GB"
    min_size              = 1
    max_size              = 3
    health_check_path     = "/health"
    health_check_interval = 10
    is_public             = false
    environment_variables = {}
  }
  frontend = {
    repository_url        = "https://github.com/hreyes-zaelot/abstract-agents-dashboard.git"
    source_directory      = "web/"
    branch                = "main"
    runtime               = "NODEJS_22"
    build_command         = "npm install && npm run build"
    start_command         = "npm start"
    port                  = 3000
    cpu                   = "1 vCPU"
    memory                = "2 GB"
    min_size              = 1
    max_size              = 3
    health_check_path     = "/"
    health_check_interval = 10
    is_public             = true
    environment_variables = {
      NODE_ENV = "production"
    }
  }
}
