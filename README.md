# Identity lab exercises

<img src=".github/robot/images/badge-wave.png" align="right" height="190" alt="Badge, the lab's door badge">

_Learn each chapter of the [Contoso Health Identity Lab](https://github.com/ChromeData/contoso-health-identity-lab) at small scale first._

## Welcome

The real lab is big: Microsoft Entra, Active Directory, AWS, ServiceNow, Terraform and GitHub Actions, all at once. These exercises take one chapter at a time and make it small. You do the easy version here, with a robot that checks each step. You do it again until it is boring. Then you do the real chapter in the lab.

- **Who is this for**: a person who knows identity ideas and wants hands-on skill with pull requests, GitHub Actions and Terraform.
- **What you'll learn**: how one change travels from a file to the real thing: branch, commit, pull request, plan, approval, apply.
- **What you'll build**: a small company that hires Sam Rivera, syncs Sam's account from Active Directory to Entra, and gives Sam access on day one.
- **Prerequisites**: a GitHub account. For the chapters on your PC: VS Code, git, the GitHub CLI (`gh`), Node.js and Terraform.
- **How long**: 30 to 45 minutes for a chapter.

| # | Chapter | You practise | Where |
|---|---|---|---|
| 0 | Warm-up: the list is the boss | `terraform plan`, say no, say yes, commit, push | Your PC |
| 1 | HR hires an employee | Change an HR record, watch a pipeline run, read its log. Then in VS Code: read the pipeline's file, write a pipeline, fix a red run | Browser and your PC |
| 2 | One account in two directories | Branch, pull request, read the plan, approve the apply, run the sync | Your PC and browser |
| 3 | Access on day one | The same flow alone, a dry run first, find out why a rule did not match | Your PC and browser |

### Easy first, then the real one

Each chapter has two parts.

1. **The easy version**, here. Badge gives you one step at a time and checks each step. Do the chapter again until you need no help: comment `/again`.
2. **The real chapter**, in the real lab, with its runbook. Then Badge checks the real lab too. On your PC, type `node tools/lab-check.mjs 2` (the number is the chapter). It reads the real Microsoft Entra tenant, read only, and it ticks **Real lab** on your progress board.

### How to start

Copy the exercises to your account. Then give Badge, the lab's door badge, **about 20 seconds** to get the first chapter ready, and **refresh the page**.

[![Copy the exercises](https://img.shields.io/badge/Copy%20the%20exercises-%E2%86%92-1E7F5C?style=for-the-badge&logo=github&labelColor=166349)](https://github.com/new?template_owner=ChromeData&template_name=identity-lab-exercises&owner=%40me&name=my-identity-lab-exercises&description=My+copy+of+the+identity+lab+exercises&visibility=public)

<details>
<summary>Having trouble? 🤷</summary><br/>

- Make the copy **public**. GitHub Actions is free on a public repository.
- If the page is the same after 20 seconds, open the **Actions** tab of your copy. A run named **robot** must be there. Wait until it is green, then refresh.

</details>

---

How it is made: one workflow (`.github/workflows/robot.yml`) and one script (`.github/robot/robot.mjs`) run each chapter in `.github/exercises/`. The exercise format follows [GitHub Skills](https://skills.github.com). AI assistance was used to build this repository. [MIT License](LICENSE)
