## Step 5: Write your own pipeline

You read a pipeline. Now you write one, from an empty file.

Your pipeline is a **check**. Each time a person changes a file, a machine tests the HR records, the same way each time. It is like the badge reader at a door: each person, each time, the same test. This idea has a name: **CI**, continuous integration.

### ⌨️ Do this

**A. Make the file**

1. In VS Code, in the Explorer, right-click the folder `.github/workflows`. Click **New File...**
2. Type the name `hr-check.yml` and press **Enter**.

**B. Type the pipeline, one part at a time**

Type it. Do not paste it: you learn the shape when you type it. Use the **space bar** to move a line to the right, 2 spaces for each level. Do not use the Tab key in the middle of a line.

Part 1, the name. It is only a label.

```yaml
name: hr-check
```

Part 2, WHEN it runs: on each push to `main`, and on each pull request to `main`.

```yaml
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
```

Part 3, the job, and the computer that does the job.

```yaml
jobs:
  check:
    runs-on: ubuntu-latest
```

Part 4, the steps of the job. `uses:` takes a ready-made step. `with:` gives a setting to that step. `run:` is a command.

```yaml
    steps:
      - name: Get the files
        uses: actions/checkout@v4

      - name: Set up Node
        uses: actions/setup-node@v4
        with:
          node-version: 22

      - name: Check the HR records
        run: node .github/sim/hr-check.mjs {{folder}}/hr
```

3. Press **Ctrl + S** to save. Look at the file. A red wavy line shows a mistake. Hold the mouse on it and VS Code tells you what is wrong.

**C. Send it to GitHub**

4. In the terminal, type these three lines. Press **Enter** after each line.

   ```
   git add .github/workflows/hr-check.yml
   git commit -m "Add the hr-check pipeline"
   git push
   ```

**D. Watch it run**

5. Click the icon **GitHub Actions**. Click **Refresh**. Your pipeline **hr-check** is in the list now. Open its run and watch the steps.

You did not start this run. Your push started it, because the file says `on: push`.

<details>
<summary>What does each step do? 🤔</summary><br/>

- **Get the files**: the computer at GitHub is new and empty. This step copies your repository to it.
- **Set up Node**: the check is a small Node program. This step puts Node version 22 on the computer, the same version each time.
- **Check the HR records**: this step runs the check. The check prints `ok` or `FAIL` for each record. One `FAIL` makes the run red.

</details>

<details>
<summary>Having trouble? 🤷</summary><br/>

- **You did this chapter before.** Your old file `hr-check.yml` is there. Remove it first: right-click the file, click **Delete**, and then type these lines in the terminal. After that, start at part A.

  ```
  git add .github/workflows
  git commit -m "Remove the old hr-check"
  git push
  ```
- **The run is red with the words "Invalid workflow file".** GitHub cannot read your file. Open the run: it gives the line number. Most times the cause is the number of spaces at the start of a line. Compare your file with the four parts above.
- **`git push` says "rejected".** Type `git pull`, then `git push` again.
- **No run of hr-check in the list.** The file must be in the folder `.github/workflows`, and its name must end with `.yml`.

</details>
