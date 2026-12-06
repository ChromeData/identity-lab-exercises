# The switches. Their values are in lab.tfvars.

variable "enable_dc" {
  description = "true = build DC01, the server that runs Active Directory."
  type        = bool
  default     = false
}

variable "enable_dc_run_command_alert_mail" {
  description = "true = send a mail each time someone runs a command on DC01."
  type        = bool
  default     = false
}

variable "alert_email" {
  description = "Who gets the alert mail."
  type        = string
  default     = ""
}
