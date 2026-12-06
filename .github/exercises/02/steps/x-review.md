## Chapter 2: done 🎉

{{img:grad}}

You built a server with one changed line, and you took that line through the whole flow.

1. **Branch**: your own copy to work in. `main` stayed safe.
2. **Commit**: a snapshot with the ticket number and the reason.
3. **Push** and **pull request**: you asked to add the change.
4. **Plan**: a pipeline showed what would change, and changed nothing. You read it.
5. **Lock**: the apply waits for a person.
6. **Merge**, then **no**: the code was in `main` and nothing was built.
7. **Yes**: Terraform built the 7 things.
8. **Sync**: Sam went from Active Directory to Entra. The service account and the admin account did not, on purpose.

### The two ideas to keep

**You approve the plan, not the code.** And: **an account that could take over the company never leaves Active Directory.** Only the OUs `Workforce` and `Disabled` are in the sync scope.

### The easy version and the real lab

| Here | In the real lab |
|---|---|
| `git switch -c {{branch}} origin/main` | The same command (step P1 of the lab's flow) |
| You push and you open the pull request | The lab **bot** pushes and opens it (`bot-gh`), so the author and the approver are two identities |
| The plan comment on the pull request | The same comment, and 4 more checks next to it (two scanners and two test sets) |
| You click **Merge** | You click **Approve** in the browser, and the bot merges |
| **Review deployments** > Reject or Approve | The same button, on the lab repository's `terraform-apply` run |
| Files in `world/azure` | A real virtual machine `vm-dc01` in Azure. It costs about $0.17 for each hour that it runs. |
| The button **Run workflow** on cloud-sync | Nothing to click: the agent on DC01 syncs about every 20 minutes |
| `directory/entra/users/sam.rivera.json` | Entra admin center > Identity > Users > Sam Rivera: **On-premises sync enabled: Yes** |

### The real one: what you will click

The [runbook for chapter 2]({{lab}}/blob/main/demo/walkdown/02-one-account-in-two-directories.md) has each step. In short:

1. The same flow as here, on branch `kan-02-dc`: in `lab/terraform/envs/dev/lab.tfvars` set `enable_dc = true` and `enable_dc_run_command_alert_mail = true`. Read the plan: it adds `vm-dc01`, its disks, `natgw-vm-dc01`, the shutdown schedule and the alert.
2. Two scripts make the server a domain controller and install the sync agent. The runbook gives the commands. You run them in the terminal.
3. **Entra admin center** > Identity > Hybrid management > Microsoft Entra Connect > **Cloud sync**. The configuration says **Healthy** and the agent says **Active**.
4. **Identity > Users > Sam Rivera**. The line **On-premises sync enabled** says **Yes**.

### Say it out loud

*"Walk me through what happens between your commit and the change in production."* Say the eight steps above in order, with no notes. Then: *"Why do you not sync your service accounts and admin accounts to the cloud?"*
