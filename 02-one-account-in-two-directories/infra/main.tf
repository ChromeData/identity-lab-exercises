# The easy version of the lab's Azure part.
# Each thing that Terraform builds is one small file in ../world/azure,
# so you can see it show up after the apply.

locals {
  dc_things = var.enable_dc ? {
    "vm-dc01"          = "The server that runs Active Directory (the domain controller)."
    "osdisk-vm-dc01"   = "The server's system disk."
    "datadisk-vm-dc01" = "The disk that holds the Active Directory database."
    "natgw-vm-dc01"    = "The NAT gateway: the server's one way out to the internet. The sync agent needs it."
    "shutdown-vm-dc01" = "A schedule that stops the server each night, to save money."
  } : {}

  alert_things = var.enable_dc && var.enable_dc_run_command_alert_mail ? {
    "ag-dc-run-command"    = "The action group: who gets the alert mail (${var.alert_email})."
    "alert-dc-run-command" = "The alert: a mail each time someone runs a command on the server."
  } : {}
}

resource "local_file" "azure" {
  for_each = merge(local.dc_things, local.alert_things)

  filename        = "${path.module}/../world/azure/${each.key}.json"
  file_permission = "0644"
  content         = jsonencode({ name = each.key, what = each.value, madeBy = "terraform-apply" })

  lifecycle {
    precondition {
      condition     = !var.enable_dc_run_command_alert_mail || var.alert_email != ""
      error_message = "alert_email is empty. The alert needs an address to send the mail to."
    }
  }
}
