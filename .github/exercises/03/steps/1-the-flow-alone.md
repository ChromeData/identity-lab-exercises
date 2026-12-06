## Step 1: The flow, with less help

Governance is off in this small company. The switch is `enable_governance` in `{{folder}}/infra/lab.tfvars`. Your ticket is `KAN-3`: turn it on.

You know the flow from chapter 2. This time I give you the list, not the commands. Try it from memory first.

### ⌨️ Do this

1. In VS Code, get the newest state of GitHub and make the branch `{{branch}}` from the newest `main`.
2. In `{{folder}}/infra/lab.tfvars`, set `enable_governance = true`. Save.
3. Commit that file. The message starts with `KAN-3:` and says why.
4. Push the branch.
5. In the browser, open the pull request.

<details>
<summary>I need the commands 🙋</summary><br/>

```
git fetch origin
git switch -c {{branch}} origin/main
```

Change the file and save it. Then:

```
git add {{folder}}/infra/lab.tfvars
git commit -m "KAN-3: turn on governance"
git push -u origin {{branch}}
```

Then open {{repo_url}} and click **Compare & pull request** > **Create pull request**.

</details>

Each time you open this box, try the next time without it. The goal is to do this flow with no notes.
