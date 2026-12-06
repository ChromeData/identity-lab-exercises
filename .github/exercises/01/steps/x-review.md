## Chapter 1: done 🎉

{{img:grad}}

You hired Sam Rivera, and you never left the HR record.

1. You gave Sam a **start date**. The pipeline ran by itself and said **Held**: a half-done record makes no account.
2. You gave Sam a **job and a manager**. The pipeline said **Hired** and made the account in Active Directory. The next sync copied it to Entra.
3. You **read the log** of the run and found the `SEND` line.
4. You opened **the pipeline's file** in VS Code, next to its run. You started a dry run by hand, and you found the `if:` line that made one step not run.
5. You **wrote a pipeline** from an empty file: `hr-check`. It tests the HR records on each push and on each pull request.
6. You made the check **red**, you read the `FAIL` line in the log, and you made it green again.
7. You proved that **nobody typed a password**.

### The one idea to keep

**HR is the source of truth.** People do not make accounts. A change in HR starts a pipeline, and the pipeline makes the account. So an account can always be traced back to an HR record.

### The easy version and the real lab

| Here | In the real lab |
|---|---|
| The file `hr/sam-rivera.yml` | Sam's HR profile and Job in **ServiceNow HR** |
| The pipeline `hr-feed` in this copy | The pipeline **hr-feed** in the lab repository. It sends the change to Microsoft Entra's inbound provisioning. |
| Your pipeline `hr-check` | The lab's pipeline **lab-tests**, and the checks on each pull request (chapter 20) |
| The word **Held** in the run | `HELD` in the connector log, until the job and the manager are saved |
| `directory/ad/Workforce/sam.rivera.json` | Sam's account in **Active Directory** on the server DC01 |
| `directory/entra/users/sam.rivera.json` | Sam in **Entra**, with source "Windows Server AD", after the next Cloud Sync cycle |
| The line `PROVISIONING LOG  Sam Rivera  Create  Success` | Entra admin center > Enterprise applications > the HR app > **Provisioning logs** |

### The real one: what you will click

When the lab is on, the [runbook for chapter 1]({{lab}}/blob/main/demo/walkdown/01-hr-hires-an-employee.md) has each step. In short:

1. **ServiceNow HR**, as an HR administrator: Sam Rivera's HR profile > **Employment start date** = today > **Save**.
2. Same record: **Jobs > New**: Department `Information Technology`, Business title `Cloud Engineer`, Manager `Joan Ferris`, Job start date today > **Save**. No screen has a password box.
3. **The connector log** on your PC. Before step 2 it says `HELD`. After step 2 it says `SEND  hire Sam Rivera, Cloud Engineer (Information Technology)`.
4. **GitHub > Actions > hr-feed** in the lab repository. A run that says **Hired: Sam Rivera**.
5. **Entra admin center** > Identity > Applications > Enterprise applications > the HR inbound provisioning app > **Provisioning logs**. Sam's row: action **Create**, status **Success**.
6. **Identity > Users**, search `Sam`. Sam is there.

You have done each of these here, at small scale. The screens are bigger. The steps are the same.

### Say it out loud

*"A new employee starts on Monday. How does the account get made in your lab, and who can see the password?"* Answer it in four sentences, with no notes.
