## Step 4: Read the plan

As soon as the pull request opened, a pipeline started: **terraform-plan**. It did what you did on your PC: it looked, and it changed nothing. Then it wrote the plan as a comment on your pull request, in plain words on top.

This comment is the most important thing to read in the whole flow. **You approve what the plan says, not what you think the code does.**

### ⌨️ Do this

1. On your pull request page, wait for the check **terraform plan (look, do not touch)** to get a green tick (about 30 seconds).
2. Scroll to the comment with the title **What this change would do**.
3. Read the bold line. Read the table: each ➕ line is one thing that would be built.
4. Is it the same number that the plan on your PC showed? It must be.
5. Come back to this page. **How many things would this change add?** Comment the number.

> If this list ever shows a thing that you did not expect, you stop. You do not merge. In the real lab, the word to fear in a plan is **destroy**.
