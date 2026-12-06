## Step 3: Push the branch and ask to add it

Now you send your branch to GitHub. Then you ask a question: *may I add this change to `main`?* That question is a **pull request**. A pull request changes nothing. It is only a request, and it is the place where the change gets checked.

### ⌨️ Do this

1. Send the branch to GitHub:

   ```
   git push -u origin {{branch}}
   ```

2. Open your repository in the browser: {{repo_url}}
3. A yellow bar says **{{branch}} had recent pushes**. Click **Compare & pull request**.
4. The title is your commit message. Leave it.
5. Click the green button **Create pull request**.

Stay on the pull request page. Checks start by themselves at the bottom of the page.

<details>
<summary>Having trouble? 🤷</summary><br/>

- **No yellow bar.** Click the **Pull requests** tab > **New pull request**. Set **compare** to `{{branch}}`. Click **Create pull request**.
- **A window asks you to sign in.** Sign in. It is git, asking who sends the push.

</details>
