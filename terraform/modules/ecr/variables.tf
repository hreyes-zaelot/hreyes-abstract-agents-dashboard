variable "project_name" {
  type        = string
  description = "Project identifier for resource tagging"
}

variable "environment" {
  type        = string
  description = "Deployment stage (dev, prod) used in repository naming"
}

variable "repositories" {
  type = map(object({
    image_tag_mutability = optional(string, "MUTABLE")
    scan_on_push         = optional(bool, true)
    force_delete         = optional(bool, false)
    max_image_count      = optional(number, 10)
  }))
  default     = {}
  description = "Map of ECR repository configurations keyed by logical name"
}
