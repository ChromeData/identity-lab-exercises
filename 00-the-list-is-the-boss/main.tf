# The list. Terraform makes one badge for each name.
locals {
  people = ["sam", "ana"]
}

resource "local_file" "badge" {
  for_each = toset(local.people)
  filename = "badges/${each.key}.txt"
  content  = "Door badge for ${each.key}"
}
