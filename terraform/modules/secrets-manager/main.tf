resource "random_password" "master" {
  length           = 32
  special          = true
  override_special = "!#$%&*()-_=+[]{}<>:?"

  lifecycle {
    ignore_changes = all
  }
}

resource "aws_secretsmanager_secret" "db_credentials" {
  name                    = "${var.project_name}-db-password-${var.environment}"
  description             = "Aurora master credentials for ${var.project_name} ${var.environment}"
  recovery_window_in_days = 0

  tags = {
    Name = "${var.project_name}-db-password-${var.environment}"
  }
}

resource "aws_secretsmanager_secret_version" "db_credentials" {
  secret_id = aws_secretsmanager_secret.db_credentials.id
  secret_string = jsonencode({
    username = var.master_username
    password = random_password.master.result
  })

  lifecycle {
    ignore_changes = [secret_string]
  }
}
