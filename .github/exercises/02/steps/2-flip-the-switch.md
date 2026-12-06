## Step 2: Flip the switch, and commit

The lab has one file of switches: `lab.tfvars`. One line is one part of the lab, **on** (`true`) or **off** (`false`). You do not build a server by clicking in a portal. You flip its switch, and Terraform builds it.

### ⌨️ Do this

1. In VS Code, open `{{folder}}/infra/lab.tfvars`.
2. Change both switches from `false` to `true`:

   ```hcl
   enable_dc                        = true
   enable_dc_run_command_alert_mail = true
   ```

   The first one builds the server. The second one sends a mail each time someone runs a command on it.
3. Press **Ctrl + S** to save.
4. Look first, on your PC, like in the warm-up:

   ```
   cd {{folder}}/infra
   terraform init
   terraform plan -var-file=lab.tfvars
   ```

   Read the last line: how many to add? Remember the number. Then go back: `cd ../..`
5. Take the file and save the snapshot. The message starts with the ticket number and says **why**:

   ```
   git add {{folder}}/infra/lab.tfvars
   git commit -m "KAN-2: build DC01 for Cloud Sync"
   ```

Your commit is on your branch, on your PC. GitHub does not have it yet.
