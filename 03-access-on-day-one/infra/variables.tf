# The switches. Their values are in lab.tfvars.

variable "enable_governance" {
  description = "true = build the Clinical catalog and the access packages."
  type        = bool
  default     = false
}
