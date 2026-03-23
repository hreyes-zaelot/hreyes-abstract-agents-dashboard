project_name = "ds"
environment  = "dev"
aws_region   = "us-east-1"

vpc_cidr             = "10.10.0.0/16"
public_subnet_cidrs  = ["10.10.1.0/24", "10.10.2.0/24"]
private_subnet_cidrs = ["10.10.10.0/24", "10.10.11.0/24"]
availability_zones   = ["us-east-1a", "us-east-1b"]

master_username     = "dbadmin"
aurora_min_capacity = 0.5
aurora_max_capacity = 2.0
deletion_protection = false

apprunner_services = {
  backend = {
    repository_url        = "https://github.com/Zaelot-Inc/abstract-agents-dashboard.git"
    source_directory      = "api/"
    branch                = "main"
    runtime               = "PYTHON_311"
    build_command         = "pip3 install . --target /app/deps"
    start_command         = "python3 main.py"
    port                  = 5000
    cpu                   = "1 vCPU"
    memory                = "2 GB"
    min_size              = 1
    max_size              = 3
    health_check_path     = "/health"
    health_check_interval = 10
    is_public             = true
    environment_variables = {
      PYTHONPATH    = "/app/deps"
      CORS_ORIGINS  = "*"
    }
  }
  frontend = {
    repository_url        = "https://github.com/Zaelot-Inc/abstract-agents-dashboard.git"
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
