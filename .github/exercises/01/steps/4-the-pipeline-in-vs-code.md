## Step 4: See the pipeline in VS Code

You saw the pipeline run in the browser. A pipeline is not magic. It is **one file**. In this step you open that file in VS Code, with its run next to it: the recipe on one side, and what the recipe did on the other side.

### ⌨️ Do this

**A. Open the file**

1. Open **VS Code** with the folder of your copy. It is the folder from the warm-up.
2. In the terminal, type `git switch main` and press **Enter**. Then type `git pull` and press **Enter**.
3. In the Explorer on the left, open `.github` > `workflows` > `hr-feed.yml`. This file is the pipeline.

**B. Open the run next to the file**

4. In the bar at the far left, click the icon **GitHub Actions**. Hold the mouse on an icon to see its name.
5. Under **Workflows**, click the arrow at **hr-feed**. Click the arrow at the top run. Click the arrow at **Send HR changes**.

You see the steps of that run. Each step has a green tick. Now the file and its run are side by side.

**C. Match the file to the run**

Read the file from top to bottom. The lines with a `#` are notes for people.

| In the file | What it means | In the run |
|---|---|---|
| `name: hr-feed` | The name of the pipeline | The name in the list **Workflows** |
| `on:` | WHEN the pipeline runs: a change in the HR folder, or a person starts it | |
| `jobs:` and `send:` | One block of work | The line **Send HR changes** |
| `runs-on: ubuntu-latest` | The computer that does the work | |
| Each `- name:` under `steps:` | One step | One line with a tick |
| `uses:` | A step that is ready-made. A different team wrote it. | |
| `with:` | A setting for a ready-made step | |
| `run:` | A command, the same as you type in a terminal | |

The run has some lines that are not in the file, such as **Set up job** and **Complete job**. GitHub adds those.

**D. Start a run from VS Code**

6. In the list **Workflows**, hold the mouse on **hr-feed**. Click the small **play** button. Its name is **Trigger workflow**.
7. A box opens at the top. It says `refs/heads/main`. Press **Enter**.
8. A second box says `Value for input dry_run`, with the word `true`. Press **Enter**. A dry run shows what the pipeline would do, and it changes nothing.
9. Click **Refresh** (the round arrow at the top of the list) until a new run is at the top. Open it as you did in B. A circle that turns means "in work". A green tick means "done".

**E. Find the line**

10. In this run, one step has no green tick: **Cloud Sync**. It has a grey sign. It did not run.
11. Find the **one line in the file** that made this step not run. VS Code shows the line numbers at the left of the file.

Comment the **line number** here.

<details>
<summary>Do you want the run on the right, as in a course video? 🎬</summary><br/>

In the top menu, click **View > Appearance > Move Primary Side Bar Right**. The file is on the left now, and the run is on the right. The same menu moves it back.

</details>

<details>
<summary>Having trouble? 🤷</summary><br/>

- **There is no icon GitHub Actions.** Press **Ctrl + Shift + X**. Type `GitHub Actions`. Pick the one from **GitHub** and click **Install**.
- **VS Code asks you to sign in.** Click **Sign in to GitHub**, then **Allow**. It is your own account.
- **The list Workflows is empty.** VS Code has the wrong folder open. Click **File > Open Folder** and pick the folder of your copy.
- **You have no folder on your PC.** Press **Ctrl + Shift + P**, type `Git: Clone`, press **Enter**, and paste `{{clone_url}}`.
- **You cannot find the play button.** Open `hr-feed.yml`. The same play button is at the top right of the file. You can also do it in the browser: **Actions** tab > **hr-feed** > **Run workflow** > **Run workflow**.

</details>
