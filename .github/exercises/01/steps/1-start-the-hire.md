## Step 1: Start Sam's hire in HR

In this small company, the folder `{{folder}}/hr` is the HR system. Each worker has one record, and each record is a short form. Sam Rivera has a record, but it is almost empty: Sam is a **pre-hire**.

You will give Sam a start date, and nothing else. Then you watch what the pipeline does with a record that is only half done.

### ⌨️ Do this

1. Open this page in a **new browser tab**, so you can read the steps here: [your copy]({{repo_url}}/tree/main/{{folder}}/hr).
2. Click the file `sam-rivera.yml`.
3. Click the **pencil** icon at the top right of the file (Edit this file).
4. Find the line `startDate:` and type today's date after it, with a space after the colon:

   ```yaml
   startDate: {{today}}
   ```

5. Click the green button **Commit changes...** at the top right. A box opens.
6. Leave **Commit directly to the main branch** selected. Click **Commit changes**.
7. Click the **Actions** tab at the top of the page. A run named **hr-feed** started by itself. Wait for the green tick (about 20 seconds).
8. Click that run. Read the box **HR feed** at the bottom of the page.

You did not start the pipeline. The change in HR started it. That is the whole trick of this chapter.

<details>
<summary>Having trouble? 🤷</summary><br/>

- **No hr-feed run in the Actions tab.** The change did not go to `main`, or the file is the same as before. Open the file again and check that the date is there.
- **The run has a red cross.** Click it and read the red line. Then fix the record.

</details>
