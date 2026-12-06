## Step 6: Merge, then say no

You read the plan. It is what you wanted. Now you **merge**: your change goes into `main`. The merge starts **terraform-apply**, and the apply stops at your lock.

First you say **no**, like in the warm-up. You must see with your own eyes that a merge alone builds nothing.

### ⌨️ Do this

1. Open your pull request: {{repo_url}}/pulls
2. Click **Merge pull request**, then **Confirm merge**.
3. Click the **Actions** tab. A run named **terraform-apply** started. Click it.
4. The first job, **plan (what will change)**, runs. Then a yellow box shows: **Review pending deployments** or **Waiting for review**.
5. Click **Review deployments**.
6. Tick the box `prod`.
7. Click **Reject**.
8. The run stops with a red cross. Open the folder `{{folder}}/world` in your repository. It is still empty.

The code is in `main`. Nothing is built. Those are two separate things, and the lock sits between them.
