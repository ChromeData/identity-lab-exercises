## Step 5: Send Sam to AWS

Sam's package gives AWS. But AWS is another company's cloud: it has its own list of users, and Sam is not in it yet. Entra sends him there with **SCIM**: a standard way for one system to make, change and remove users in another system. No person makes the user in AWS.

Entra has a button named **Provision on demand**: send one person now, and show each stage. The pipeline here does the same.

### ⌨️ Do this

1. Open the **Actions** tab. On the left, click **provision-on-demand**.
2. Click **Run workflow**. The box says `sam.rivera`. Click the green **Run workflow** button.
3. Open the run and read the four stages:
   - **Import**: read the person from Entra.
   - **Scope**: is this person allowed to go to AWS? (Does a package give it?)
   - **Match**: does AWS have this user already?
   - **Action**: create or update.
4. Open `{{folder}}/world/aws/identity-center/users`. Sam is there.
5. Now try the worker who got no package. **Run workflow** again, and type `ana.lima` in the box. Open the run. Which stage stopped her, and what word does it say?
