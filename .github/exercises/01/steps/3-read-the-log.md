## Step 3: Read the log of the run

The box at the bottom of a run is the short story. The **log** is the full story: each line that the pipeline printed, in order. When a pipeline does a thing you did not expect, the log is where you look. People will ask you "what did the run do?" and the answer is always in the log.

### ⌨️ Do this

1. Open the **Actions** tab.
2. On the left, click **hr-feed**. You see only the hr-feed runs now.
3. Click the newest run (the top one).
4. Click the box **Send HR changes**. This is the **job**. The log opens.
5. Click the line **Read the HR records and send the changes**. It opens and shows what that step printed.
6. Find the line that starts with `SEND`.
7. Copy that whole line. Come back to this page and paste it in the comment box at the bottom. Click **Comment**.

Three words to keep: a **workflow** is the pipeline's recipe (a file in `.github/workflows`). A **run** is one time that the recipe ran. A **job** is one block of work in a run, and a job has **steps**.
