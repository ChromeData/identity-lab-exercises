## Step 5: Put a lock on the apply

After the merge, a second pipeline makes the change for real: **terraform-apply**. In the real lab it never just runs. It stops and waits for a person to say yes. That wait is a lock, and on GitHub the lock is called an **environment** with a **required reviewer**.

Your copy has no lock yet. You make it now, one time. It stays for all the next chapters.

### ⌨️ Do this

1. In your repository, click **Settings** (the last tab at the top).
2. On the left, click **Environments**.
3. Click **New environment**. Name it `prod`. Click **Configure environment**.
4. Tick the box **Required reviewers**.
5. In the search box, type your user name `{{login}}` and click it.
6. Click **Save protection rules**.
7. Come back to this page and comment `done`.

I can not see you click in Settings. So I look at the lock itself when you say `done`.

<details>
<summary>Why "prod"? 🤔</summary><br/>

It is short for production: the real thing, not a test. The apply job in `.github/workflows/terraform-apply.yml` has the line `environment: prod`. That line is what makes the job wait for the reviewer.

</details>
