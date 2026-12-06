# Chapter 3: Access on day one (the easy version)

| Folder | What it stands for |
|---|---|
| `infra/` | The Terraform code. `lab.tfvars` holds the switch for governance. |
| `access/birthright-rules.json` | The rules: which job title gets which access package. |
| `directory/entra/users/` | The workers in Entra. HR decided their department and job title. |
| `world/` | What Terraform and the pipelines built: packages, who got one, users in AWS. |
