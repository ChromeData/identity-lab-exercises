## Step 2: Give Sam a job

Did you read the box in the run? It said:

> **Held:** Sam Rivera - HR gave a start date but no job yet.

The pipeline saw Sam, and it did **nothing**. A record that is half done makes no account. In the real lab the connector prints the same word: `HELD`. It waits until HR finishes the record.

Now finish it.

### ⌨️ Do this

1. Open `sam-rivera.yml` again ([here]({{repo_url}}/blob/main/{{folder}}/hr/sam-rivera.yml)) and click the **pencil**.
2. Fill the three lines under `# Job`, exactly like this:

   ```yaml
   department: Information Technology
   jobTitle: Cloud Engineer
   manager: Joan Ferris
   ```

3. Click **Commit changes...**, then **Commit changes**.
4. Open the **Actions** tab. A new **hr-feed** run started. Wait for the green tick.
5. Click the run and read the box **HR feed**. This time it says **Hired**.
6. Look at what the pipeline made. Open the folder `{{folder}}/directory`:
   - `ad/Workforce/sam.rivera.json` is Sam's account in Active Directory.
   - `entra/users/sam.rivera.json` is Sam in Microsoft Entra.

Look at the HR form one more time. It has no password box. Nobody sent a ticket to IT.

<details>
<summary>Having trouble? 🤷</summary><br/>

- **The run says Held again.** Read the reason in the box. A word is spelled in a different way, or a line is still empty.
- **Capital letters matter.** `Cloud Engineer`, not `cloud engineer`.

</details>
