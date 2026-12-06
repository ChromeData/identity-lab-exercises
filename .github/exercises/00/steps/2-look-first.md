## Step 2: Change the list, then look first

Open the folder `{{folder}}` in the file list on the left. It holds two things:

- `main.tf` is **the list**: the people who must have a door badge.
- `badges/` holds **the real things**: one badge file for each name.

Right now the list and the badges match: sam and ana. You will add one person to the list. Then you ask Terraform one question: *what would you do?* That question is `terraform plan`. A plan changes **nothing**. It only looks.

### ⌨️ Do this

1. Click `main.tf` to open it. Find line 3:

   ```hcl
     people = ["sam", "ana"]
   ```

2. Add your own first name to the list, in small letters. For Kai it looks like this:

   ```hcl
     people = ["sam", "ana", "kai"]
   ```

3. Press **Ctrl + S** to save.
4. In the terminal, go into the folder:

   ```
   cd {{folder}}
   ```

5. Get Terraform ready. You do this one time for a folder:

   ```
   terraform init
   ```

6. Now look first:

   ```
   terraform plan
   ```

7. Read what it prints. You need only two things:
   - a green block with a `+` in front of your name. `+` means "I would make this".
   - the last line: `Plan: 1 to add, 0 to change, 0 to destroy.`

Look in the `badges` folder. There is no new badge. The plan only looked.

<details>
<summary>Having trouble? 🤷</summary><br/>

- **"No changes."** You did not save the file. Click in `main.tf`, press **Ctrl + S**, run `terraform plan` again.
- **A red error about a comma or a quote.** Line 3 must look like the example: each name in `"` marks, a comma between names.
- **I do not answer.** Copy the line that starts with `Plan:` from the terminal and paste it here as a comment.

</details>
