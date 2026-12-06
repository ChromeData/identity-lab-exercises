## Step 1: Make a branch

`main` is the real copy of the code. You never change `main` directly. You make a **branch**: your own copy to work in. If you break a thing on your branch, `main` does not care.

In the real lab each change has a ticket, and the branch has the ticket's number in its name. Your ticket is `KAN-2`: build the server DC01.

### ⌨️ Do this

1. Open your copy in **VS Code** (the folder you cloned in the warm-up) and open a terminal: **Terminal > New Terminal**.
2. Get the newest state of GitHub:

   ```
   git fetch origin
   ```

3. Make the branch from the newest `main`, and move onto it:

   ```
   git switch -c {{branch}} origin/main
   ```

4. Look at the bottom left corner of VS Code. It shows `{{branch}}` now. That corner always tells you which branch you are on.

<details>
<summary>Having trouble? 🤷</summary><br/>

- **"a branch named '{{branch}}' already exists".** You made it before. Type `git switch {{branch}}`.
- **I do not answer.** Type `git branch --show-current` and paste what it prints here as a comment.
- **You did not do the warm-up on this PC.** Clone first: Ctrl+Shift+P > `Git: Clone` > `{{clone_url}}`, open it, then `node tools/setup.mjs` in the terminal.

</details>
