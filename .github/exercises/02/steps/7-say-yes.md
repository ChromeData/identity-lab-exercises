## Step 7: Say yes

Now run the apply again, and this time let it through.

### ⌨️ Do this

1. Open the **Actions** tab and click the **terraform-apply** run with the red cross.
2. At the top right, click **Re-run jobs**, then **Re-run all jobs**, then the green **Re-run jobs** button.
3. Wait for the yellow box. Click **Review deployments**.
4. Read the plan one more time: click the job **plan (what will change)**, or read the box at the bottom of the run. **Read the plan, then answer.**
5. Tick `prod` and click **Approve and deploy**.
6. Wait for the green tick. Read the box **What changed**: `7 added, 0 changed, 0 destroyed`.
7. Open the folder `{{folder}}/world/azure` in your repository. The server and its parts are there. Click `vm-dc01.json`.

You said yes two times in this flow: one time for the code (the merge), and one time for the exact plan (the approval). In the real lab that is the rule for every change.
