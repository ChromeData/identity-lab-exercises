## Step 1: Get the exercise on your PC

Your copy lives on GitHub. To work on it, you make a copy of it on your PC. That is called a **clone**.

### ⌨️ Do this

1. Open **VS Code**.
2. Press **Ctrl + Shift + P**. A box opens at the top.
3. Type `Git: Clone` and press **Enter**.
4. Paste this and press **Enter**:

   ```
   {{clone_url}}
   ```

5. Pick a folder to keep it in. **Documents** is fine. Click **Select as Repository Destination**.
6. VS Code asks "Would you like to open the cloned repository?" Click **Open**.
7. VS Code asks "Do you trust the authors?" Click **Yes, I trust the authors**. This is your own copy.
8. In the top menu, click **Terminal > New Terminal**. A terminal opens at the bottom.
9. Type this in the terminal and press **Enter**:

   ```
   node tools/setup.mjs
   ```

10. Read what it prints. Each line must start with `OK`. The last line must say **Badge got your hello**.

Then come back to this page. I answer here in less than a minute.

<details>
<summary>What did that setup do? 🤔</summary><br/>

It checked that `git`, `gh` and `terraform` work on your PC. Then it turned on a small helper, in this folder only. The helper tells me three things when they happen: the branch you are on, your commits, and the numbers that `terraform plan` and `terraform apply` print. It sends no file, no password and no key. You can read it: the folder `tools/monitor`.

</details>

<details>
<summary>Having trouble? 🤷</summary><br/>

- **You did this chapter before.** You have the folder already. Open it in VS Code, open a terminal, type `git switch main`, then `git pull`, then `node tools/setup.mjs`.
- **A line starts with `!!`.** That line says what to fix. Fix it and run the setup again.
- **"terraform did not answer".** Close the terminal (the bin icon), open a new one, and run the setup again.

</details>
