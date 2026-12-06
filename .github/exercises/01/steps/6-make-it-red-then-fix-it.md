## Step 6: Make it red, then fix it

A check that is always green teaches you nothing. The value of a check is the day that it is **red**: it stops a bad change, and it tells you why. In this step you make that day happen.

This is the loop of all pipeline work: **change, push, read the result, fix, push again.** The real lab has the same rule in chapter 20: a check counts only after you saw it fail.

### ⌨️ Do this

**A. Make a mistake, as an HR person can**

1. In VS Code, open `{{folder}}/hr/sofia-reyes.yml`.
2. Change the line `startDate: 2026-10-19` to `startDate: 19 October`. Save.
3. In the terminal:

   ```
   git add {{folder}}/hr/sofia-reyes.yml
   git commit -m "Change Sofia's start date"
   git push
   ```

**B. See it go red, and read why**

4. Click the icon **GitHub Actions**. Click **Refresh**. The new run of **hr-check** gets a red X.
5. Open the run. Hold the mouse on the job **check**. Click the small button **View job logs**. The log opens in VS Code.
6. Find the line that starts with `FAIL`. Copy the whole line and paste it here as a comment.

**C. Fix it**

7. Change the line back to `startDate: 2026-10-19`. Save.
8. In the terminal:

   ```
   git add {{folder}}/hr/sofia-reyes.yml
   git commit -m "Fix Sofia's start date"
   git push
   ```

9. Click **Refresh**. The new run is green.

<details>
<summary>What did hr-feed do with the bad record? 🤔</summary><br/>

Your push changed a file in the HR folder, so **hr-feed** ran too. It stayed green, and it said **Held** for Sofia: it did not send a record that it could not read. Two pipelines saw the same mistake. One stopped the bad record. The other one told you about it.

</details>

<details>
<summary>Having trouble? 🤷</summary><br/>

- **You cannot find the button View job logs.** Do it in the browser: **Actions** tab > **hr-check** > the red run > the job **check** > the red step.
- **`git push` says "rejected".** Type `git pull`, then `git push` again.
- **The run is green after the mistake.** The check found no mistake. Look at the file on GitHub: is the bad date there? Save the file, then commit and push again.

</details>
