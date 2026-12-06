## Step 3: Look first, then do

The packages exist, but nobody has one. Now the rules do their work. Open `{{folder}}/access/birthright-rules.json`: each rule says *this department and this job title get this package*.

A pipeline named **auto-assign** reads the workers in Entra, finds the rule for each one, and gives the package. It has two modes, and you know the idea already: `dry-run` is the plan, `execute` is the apply.

### ⌨️ Do this

1. Open the **Actions** tab. On the left, click **auto-assign**.
2. Click **Run workflow**. Leave the mode on `dry-run`. Click the green **Run workflow** button.
3. Wait for the green tick. Open the run and read the table: who **would get** which package? One worker gets nothing. Remember the name.
4. Now do it for real: **Run workflow** again, set the mode to `execute`, and run.
5. Open `{{folder}}/world/entra/assignments` in your repository. Open `sam.rivera.json` and read the line `how`.

Sam did not ask. A manager did not approve. The job title did it. That is birthright access.
