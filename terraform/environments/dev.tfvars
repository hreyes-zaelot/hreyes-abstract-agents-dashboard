project_name = "abstract-agents"
environment  = "dev"
aws_region   = "us-east-1"

vpc_cidr             = "10.10.0.0/16"
public_subnet_cidrs  = ["10.10.1.0/24", "10.10.2.0/24"]
private_subnet_cidrs = ["10.10.10.0/24", "10.10.11.0/24"]
availability_zones   = ["us-east-1a", "us-east-1b"]

master_username          = "dbadmin"
db_instance_class        = "db.t3.micro"
db_allocated_storage     = 20
db_max_allocated_storage = 50
deletion_protection      = false

ecs_task_cpu        = "256"
ecs_task_memory     = "512"
ecs_container_image = "728362853791.dkr.ecr.us-east-1.amazonaws.com/dev/agent"

api_gateway_stage_name = "dev"

s3_bucket_name = "agentic-dashboard"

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
      PYTHONPATH          = "/app/deps"
      GITHUB_REDIRECT_URI = "https://qjq2pfajnm.us-east-1.awsapprunner.com/api/github/callback"
      S3_BUCKET_NAME      = "agentic-dashboard"
    }
  }
  frontend = {
    repository_url        = "https://github.com/Zaelot-Inc/abstract-agents-dashboard.git"
    source_directory      = "web/"
    branch                = "main"
    runtime               = "NODEJS_22"
    build_command         = "export NEXT_PUBLIC_API_URL=https://rnvnucnmwv.us-east-1.awsapprunner.com && npm install && npm run build"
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
      NODE_ENV            = "production"
      NEXT_PUBLIC_API_URL = "https://rnvnucnmwv.us-east-1.awsapprunner.com"
    }
  }
}
