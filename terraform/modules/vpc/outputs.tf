output "vpc_id" {
  value       = aws_vpc.main.id
  description = "ID of the created VPC"
}

output "public_subnet_ids" {
  value       = aws_subnet.public[*].id
  description = "IDs of the two public subnets"
}

output "private_subnet_ids" {
  value       = aws_subnet.private[*].id
  description = "IDs of the two private subnets"
}

output "apprunner_security_group_id" {
  value       = aws_security_group.apprunner.id
  description = "ID of the App Runner VPC connector security group"
}

output "aurora_security_group_id" {
  value       = aws_security_group.aurora.id
  description = "ID of the Aurora security group"
}

output "nat_gateway_id" {
  value       = aws_nat_gateway.main.id
  description = "ID of the NAT Gateway"
}

output "ecs_security_group_id" {
  value       = aws_security_group.ecs.id
  description = "ID of the ECS Fargate task security group"
}
