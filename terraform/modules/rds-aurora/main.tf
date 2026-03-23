resource "aws_db_subnet_group" "aurora" {
  name       = "${var.project_name}-${var.environment}-aurora-subnet-group"
  subnet_ids = var.private_subnet_ids

  tags = {
    Name = "${var.project_name}-${var.environment}-aurora-subnet-group"
  }
}

resource "aws_rds_cluster" "aurora" {
  cluster_identifier = "${var.project_name}-${var.environment}-aurora"
  engine             = "aurora-postgresql"
  engine_version     = "17.4"
  database_name      = var.database_name
  master_username    = var.master_username
  master_password    = var.master_password

  db_subnet_group_name   = aws_db_subnet_group.aurora.name
  vpc_security_group_ids = [var.aurora_security_group_id]

  serverlessv2_scaling_configuration {
    min_capacity = var.min_capacity
    max_capacity = var.max_capacity
  }

  deletion_protection     = var.deletion_protection
  skip_final_snapshot     = true
  storage_encrypted       = true
  apply_immediately       = true
  backup_retention_period = 7
  preferred_backup_window = "03:00-04:00"

  tags = {
    Name = "${var.project_name}-${var.environment}-aurora"
  }
}

resource "aws_rds_cluster_instance" "aurora_instance" {
  identifier          = "${var.project_name}-${var.environment}-aurora-instance-1"
  cluster_identifier  = aws_rds_cluster.aurora.id
  instance_class      = "db.serverless"
  engine              = aws_rds_cluster.aurora.engine
  engine_version      = aws_rds_cluster.aurora.engine_version
  publicly_accessible = false

  tags = {
    Name = "${var.project_name}-${var.environment}-aurora-instance-1"
  }
}
