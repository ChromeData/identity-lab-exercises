## Step 5: Save your work and send it to GitHub

Your change is only on your PC. GitHub still has the old list. Two words to learn:

- A **commit** is a saved snapshot of your change, with a short note that says why.
- A **push** sends your commits up to GitHub.

### ⌨️ Do this

1. Go back up to the main folder of your copy:

   ```
   cd ..
   ```

2. Tell git to take all the files that changed:

   ```
   git add .
   ```

3. Save the snapshot. The note in the `"` marks is yours to write:

   ```
   git commit -m "Add a door badge for me"
   ```

4. Send it to GitHub:

   ```
   git push
   ```

I see the push from here. Then I check that the list on GitHub and the badges on GitHub match.

<details>
<summary>Having trouble? 🤷</summary><br/>

- **`git push` says "rejected".** GitHub has a commit that your PC does not have. Type `git pull --rebase`, then `git push` again.
- **A window asks you to sign in to GitHub.** Sign in. It is git, asking who sends the push.

</details>
