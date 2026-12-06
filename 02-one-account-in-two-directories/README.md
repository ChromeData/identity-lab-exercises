# Chapter 2: One account in two directories (the easy version)

| Folder | What it stands for |
|---|---|
| `infra/` | The Terraform code. `lab.tfvars` holds the switches. |
| `world/` | The real things that Terraform built. Empty until an apply. |
| `directory/ad/` | Active Directory. One folder for each OU (a drawer for accounts). |
| `directory/entra/` | Microsoft Entra ID. Empty until the sync runs. |

You change `infra/lab.tfvars` only. The pipelines do the rest.
