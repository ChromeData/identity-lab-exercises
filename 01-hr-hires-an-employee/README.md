# Chapter 1: HR hires an employee (the easy version)

This folder is a small company.

| Folder | What it stands for |
|---|---|
| `hr/` | The HR system. One file for each worker. Only HR writes here. |
| `directory/ad/` | Active Directory, the directory in the company's own building. |
| `directory/entra/` | Microsoft Entra ID, the directory in the cloud. |

The pipeline `hr-feed` (see the **Actions** tab) reads `hr/` and makes the accounts.
You never write in `directory/`. The pipeline does.
