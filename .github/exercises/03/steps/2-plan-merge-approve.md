## Step 2: Read the plan, merge, approve

Three things, in this order. Do not change the order: **read first**.

### ⌨️ Do this

1. On your pull request, wait for **terraform plan** and read the comment **What this change would do**.
2. Come back here and comment the number: **how many things would it add?**
3. Go to the pull request and **merge** it.
4. Open the **Actions** tab > **terraform-apply**. Read the plan in the run. Then **Review deployments** > tick `prod` > **Approve and deploy**.
5. Open `{{folder}}/world/entra` in your repository. Look at what Terraform built. Open one access package and read the line `gives`.

An **access package** is a bundle of apps for one job. The **catalog** is the shelf that holds the packages.
