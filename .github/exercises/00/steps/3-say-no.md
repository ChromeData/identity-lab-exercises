## Step 3: Say no

`terraform apply` is the command that makes the change for real. But it does not just do it. It shows you the plan one more time, and then it stops and asks you.

First you will say **no**, to see with your own eyes that no means no.

### ⌨️ Do this

1. In the terminal, type:

   ```
   terraform apply
   ```

2. Terraform shows the same plan. Then it asks:

   ```
   Do you want to perform these actions?
     Terraform will perform the actions described above.
     Only 'yes' will be accepted to approve.

     Enter a value:
   ```

3. Type `no` and press **Enter**.
4. Terraform prints `Apply cancelled.`
5. Look in the `badges` folder. Still no new badge. Nothing happened.

> In the real lab the same question comes as a button on GitHub: **Reject** or **Approve and deploy**. It is the same idea: nothing changes until a person says yes.
