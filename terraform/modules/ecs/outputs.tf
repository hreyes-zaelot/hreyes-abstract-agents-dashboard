output "cluster_arn" {
  value       = aws_ecs_cluster.main.arn
  description = "ARN of the ECS cluster"
}

output "cluster_name" {
  value       = aws_ecs_cluster.main.name
  description = "Name of the ECS cluster"
}

output "task_definition_arn" {
  value       = aws_ecs_task_definition.agent_task.arn
  description = "Full ARN of the task definition (includes revision)"
}

output "task_definition_family" {
  value       = aws_ecs_task_definition.agent_task.family
  description = "Task definition family name (without revision)"
}

output "task_execution_role_arn" {
  value       = aws_iam_role.task_execution_role.arn
  description = "ARN of the task execution role"
}

output "task_role_arn" {
  value       = aws_iam_role.task_role.arn
  description = "ARN of the task role"
}

output "log_group_name" {
  value       = aws_cloudwatch_log_group.agent_task.name
  description = "CloudWatch log group name for container logs"
}
