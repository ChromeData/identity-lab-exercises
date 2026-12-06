## Chapter 3: done 🎉

{{img:grad}}

Sam Rivera has his day-one access, and no person gave it to him.

1. You did the **whole flow** from memory: branch, commit, push, pull request.
2. You **read the plan** (4 to add), merged, and approved the apply.
3. You ran the assignment as a **dry run first**, then for real. The job title gave Sam his package.
4. You found out **why Ana got nothing**: HR wrote a job title that no rule knows. The fix is in HR.
5. You sent Sam to **AWS** with SCIM, and you saw the Scope stage skip Ana.

### The two ideas to keep

**Birthright access comes from HR data, so bad HR data means wrong access.** And: **look first, then do**. A plan before an apply. A dry run before an execute.

### The easy version and the real lab

| Here | In the real lab |
|---|---|
| `enable_governance = true` in `lab.tfvars` | The same switch (and `enable_nhi_governance`) in `lab/terraform/envs/dev/lab.tfvars` |
| Files in `world/entra/access-packages` | Entra admin center > Identity governance > Entitlement management > **Access packages** |
| `access/birthright-rules.json` | `lab/iga/birthright-rules.json` |
| The pipeline **auto-assign**: dry-run, then execute | The script `Invoke-PostApply.ps1`: `-ListOnly`, then the dry run, then `-Execute` |
| "No rule matches" for Ana | "No package on Sam": the job title in HR does not match the rule |
| The pipeline **provision-on-demand** | Entra > Enterprise applications > AWS IAM Identity Center > Provisioning > **Provision on demand** |
| `world/aws/identity-center/users/sam.rivera.json` | Sam in **AWS IAM Identity Center**, and AWS in Sam's **My Apps** |

### The real one: what you will click

The [runbook for chapter 3]({{lab}}/blob/main/demo/walkdown/03-access-on-day-one.md) has each step, and it has more steps than this easy version (a Jira ticket, the AWS re-link, the SCIM token). The ones you practised here:

1. The flow on branch `kan-03-governance`: `enable_governance = true`. The plan adds the Clinical catalog and the packages.
2. In the terminal: `Invoke-PostApply.ps1 -ListOnly`, then the dry run, then `-Execute`.
3. **Entra admin center** > Enterprise applications > **AWS IAM Identity Center** > Provisioning > **Provision on demand** > pick Sam Rivera. Four stages: import, scope, match, create. Each one says Success.
4. As Sam: `https://myapps.microsoft.com` > **AWS**.
5. As Sam: **My Access** > Access packages > **Active**. The package is there, and Sam never asked for it.

### Say it out loud

*"A new nurse says she can not open the charting app on her first day. Where do you look first, and why?"* Start your answer with HR.
