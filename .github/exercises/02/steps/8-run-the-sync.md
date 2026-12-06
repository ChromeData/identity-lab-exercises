## Step 8: Run the sync

The server exists now, so the sync agent on it can work. The agent reads Active Directory and copies the accounts up to Entra. In the real lab it runs by itself about every 20 minutes. Here you start one cycle with a button.

Look at Active Directory first: the folder `{{folder}}/directory/ad`. It has four **OUs**. An OU is a drawer for accounts: `Workforce`, `Disabled`, `ServiceAccounts` and `PrivilegedAccounts`. The folder `directory/entra/users` is empty.

### ⌨️ Do this

1. Open the **Actions** tab.
2. On the left, click **cloud-sync**.
3. On the right, click **Run workflow**. A small box opens. Click the green **Run workflow** button.
4. Wait for the green tick. Click the run and read the table at the bottom.
5. Open `{{folder}}/directory/entra/users`. Sam is there now. Click `sam.rivera.json` and read the last two lines.

Now the question. The account `svc-backup` is in Active Directory. It is **not** in Entra. **Why?**

- **A.** The sync had an error for that account
- **B.** Its OU is not in the sync scope
- **C.** It has no password

Comment one letter.
