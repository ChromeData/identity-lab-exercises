# The easy version of the lab's governance part.
# An access package is a bundle of apps for one job.
# Each thing that Terraform builds is one small file in ../world/entra.

locals {
  packages = {
    "nurse-clinical-apps"       = { name = "Nurse - Clinical Apps", gives = ["ServiceNow"] }
    "icu-critical-care-apps"    = { name = "ICU - Critical Care Apps", gives = ["ServiceNow", "ICU charting"] }
    "it-cloud-engineering-apps" = { name = "IT - Cloud Engineering Apps", gives = ["ServiceNow", "AWS"] }
  }
}

resource "local_file" "catalog" {
  count = var.enable_governance ? 1 : 0

  filename        = "${path.module}/../world/entra/catalogs/clinical.json"
  file_permission = "0644"
  content         = jsonencode({ name = "Clinical", what = "The catalog: the shelf that holds the access packages.", madeBy = "terraform-apply" })
}

resource "local_file" "package" {
  for_each = var.enable_governance ? local.packages : {}

  filename        = "${path.module}/../world/entra/access-packages/${each.key}.json"
  file_permission = "0644"
  content = jsonencode({
    name   = each.value.name
    what   = "Access package. It gives: ${join(", ", each.value.gives)}."
    gives  = each.value.gives
    madeBy = "terraform-apply"
  })

  depends_on = [local_file.catalog]
}
