import { row, todo, warn, runsSince, link, branchRows, gate, gateNudge } from '../../robot/checks.mjs';

const F = '02-one-account-in-two-directories';
const TFV = `${F}/infra/lab.tfvars`;
const WANT = { enable_dc: 'true', enable_dc_run_command_alert_mail: 'true' };
const built = (ctx) => ctx.dir(`${F}/world/azure`).filter((f) => f.endsWith('.json')).length;

export default {
  id: '02',
  folder: F,
  branch: 'kan-02-dc',
  cleanBranches: (state) => Array.from({ length: state.run }, (_, i) => `kan-02-dc${i ? `-${i + 1}` : ''}`),
  title: 'One account in two directories',
  intro: `Sam's account lives in Active Directory, on a server in the company's own building. Sam also needs to be in Microsoft Entra, in the cloud. A small agent on that server copies the accounts up. That is **Cloud Sync**: one account, two directories.

But the server does not exist yet. In this chapter you build it the way the real lab does: **you change one line in a file, and the change travels through a pull request, a plan and an approval.** This flow is the heart of the lab. You will use it in almost every chapter.

You work on your PC in VS Code, and in the browser.`,
  real: {
    runbook: 'https://github.com/ChromeData/contoso-health-identity-lab/blob/main/demo/walkdown/02-one-account-in-two-directories.md',
    ask: 'the value of **On-premises sync enabled** on Sam Rivera\'s user page in Entra.',
    example: '<the value>',
    match: /^\W*yes\b/i,
    // Read from the real lab by tools/lab-check.mjs, on the learner's PC.
    async live(lab) {
      const u = lab.worker();
      if (!u) return [{ ok: false, text: `Entra has no user ${lab.name} yet`, fix: 'Run chapter 1 and then chapter 2 in the real lab first.' }];
      const synced = u.onPremisesSyncEnabled === true;
      return [
        { ok: true, text: `Entra has the user ${lab.name}` },
        { ok: synced, text: `On-premises sync enabled: ${synced ? 'Yes' : 'No'}`, fix: 'The account is in Entra, but it did not come from Active Directory. In the real lab: the server DC01 must be on and Cloud Sync must run one time.' },
      ];
    },
  },
  steps: [
    {
      file: '1-make-a-branch.md',
      on: ['dispatch:git-checkout', 'push', 'comment'],
      hint: 'Two commands in the VS Code terminal, in the folder of your copy: `git fetch origin` and then `git switch -c {{branch}} origin/main`. If I do not answer, type `git branch --show-current`, and paste what it prints here.',
      check(ctx) {
        const b = ctx.branch;
        const seen = ctx.facts('git-checkout');
        if (seen.some((f) => f.branch === b) || ctx.branchExists(b) || ctx.said().some((s) => s.trim() === b)) return [row(true, `You made the branch \`${b}\` on your PC`), row(true, 'Your work is now apart from `main`. `main` stays safe.')];
        const last = seen.at(-1);
        if (last && last.branch !== 'main') return [row(false, `You are on a branch named \`${last.branch}\``, `I look for the name \`${b}\`. Type: \`git switch -c ${b} origin/main\``)];
        return [todo(`You made the branch \`${b}\``, `In the terminal: \`git fetch origin\` then \`git switch -c ${b} origin/main\``)];
      },
    },
    {
      file: '2-flip-the-switch.md',
      on: ['dispatch:git-commit', 'push', 'comment'],
      hint: 'In `{{folder}}/infra/lab.tfvars` change the two `false` words to `true` and save (Ctrl+S). Then: `git add {{folder}}/infra/lab.tfvars` and `git commit -m "KAN-2: build DC01 for Cloud Sync"`.\n\nWrong message? Type `git commit --amend -m "KAN-2: build DC01 for Cloud Sync"`.\n\nCommitted on `main` by mistake? Type `git switch {{branch}}` and then `git merge main`. Your commit is on the branch now.',
      check(ctx) {
        const b = ctx.branch;
        let c = ctx.facts('git-commit').filter((f) => f.branch === b).at(-1);
        if (!c && ctx.branchExists(b)) {
          const top = ctx.commits(b)[0];
          const main = ctx.commits('main')[0];
          if (top && main && top.sha !== main.sha) c = { subject: top.commit.message.split('\n')[0], files: null };
        }
        if (!c) {
          const other = ctx.facts('git-commit').at(-1);
          if (other) return [row(false, `You made a commit on \`${other.branch}\`, not on \`${b}\``, 'Comment `/hint` and I tell you how to move it.')];
          return [todo(`A commit on the branch \`${b}\``, 'Change the file, save it, then `git add` and `git commit`.')];
        }
        return [
          row(true, `You made a commit on \`${b}\`: "${c.subject}"`),
          row(/^KAN-2\b/i.test(c.subject), 'The message starts with the ticket number `KAN-2:`', 'Fix the message: `git commit --amend -m "KAN-2: build DC01 for Cloud Sync"`'),
          row(!c.files || c.files.includes(TFV), 'The commit changes `infra/lab.tfvars`', `The commit does not have the file. Type \`git add ${TFV}\` and commit again.`),
        ];
      },
    },
    {
      file: '3-push-and-ask.md',
      on: ['pull_request', 'push'],
      hint: 'Push: `git push -u origin {{branch}}`. Then open your repository in the browser: {{repo_url}} . A yellow bar shows your branch. Click **Compare & pull request**, then **Create pull request**.',
      check(ctx) {
        return branchRows(ctx, TFV, WANT).rows;
      },
    },
    {
      file: '4-read-the-plan.md',
      on: ['comment', 'run:terraform-plan'],
      hint: 'Open your pull request. Scroll down to the comment with the title **What this change would do**. Count the lines with ➕. Or read the bold line: `Plan: N to add`. Comment that number.',
      check(ctx) {
        const run = runsSince(ctx, 'terraform-plan.yml').find((r) => r.head_branch === ctx.branch);
        const rows = [];
        if (!run || run.status !== 'completed') rows.push(todo('The check terraform-plan finished on your pull request', 'It takes about 30 seconds. Look at the bottom of the pull request.'));
        else rows.push(row(run.conclusion === 'success', `The check ${link(run, 'terraform-plan')} ran on your pull request`, 'The plan stopped. Open the pull request and read the comment: it says why.'));
        const n = ctx.saidNumber();
        if (n === null) rows.push(todo('Your answer: how many things would this change add? Comment the number.'));
        else rows.push(row(n === 7, n === 7 ? 'Right: the plan adds **7** things, changes 0, destroys 0' : `Your answer: ${n}`, 'Open the pull request. In the comment **What this change would do**, read the bold line that starts with `Plan:`.'));
        return rows;
      },
    },
    {
      file: '5-put-a-lock-on-apply.md',
      on: ['comment'],
      hint: 'In your repository: **Settings** (top right) > **Environments** (left) > **New environment** > name `prod` > **Configure environment** > tick **Required reviewers** > type your user name `{{login}}` and click it > **Save protection rules**. Then comment `done` here.',
      check(ctx) {
        if (!ctx.said().length) return [todo('You made the lock and you commented `done`')];
        const env = ctx.environment('prod');
        const locked = !!env && (env.protection_rules || []).some((r) => r.type === 'required_reviewers');
        return [
          row(!!env, 'The environment `prod` exists', 'Settings > Environments > New environment. The name must be `prod`, in small letters.'),
          row(locked, locked ? 'The lock is on: `prod` waits for a reviewer, and the reviewer is you' : '`prod` has no required reviewer yet', 'Open the environment `prod`. Tick **Required reviewers**, add your user name, and click **Save protection rules**. Then comment `done` again.'),
        ];
      },
    },
    {
      file: '6-merge-and-say-no.md',
      on: ['run:terraform-apply', 'merged', 'pull_request:closed'],
      nudge: gateNudge,
      hint: 'Open your pull request and click **Merge pull request**, then **Confirm merge**. Open the **Actions** tab and click the run **terraform-apply**. In the yellow box click **Review deployments**, tick `prod`, and click **Reject**.',
      check(ctx) {
        const pr = ctx.prs(ctx.branch).find((p) => p.merged_at);
        if (!pr) return [todo('Your pull request is merged', 'Open the pull request. Click **Merge pull request**, then **Confirm merge**.')];
        const g = gate(ctx);
        const rows = [row(true, `Pull request #${pr.number} is merged: your change is in \`main\``)];
        if (!g.run) return [...rows, todo('The pipeline terraform-apply started', 'It starts by itself a few seconds after the merge. Open the **Actions** tab.')];
        if (g.rejected) return [...rows, row(true, 'terraform-apply started, and it waited for you'), row(true, 'You said **no**: you rejected the apply'), row(built(ctx) === 0, 'Nothing was built: the folder `world/azure` is still empty')];
        if (g.approved) return [...rows, warn('You said yes straight away, so I did not see you say no', 'That is fine. The next time you practise this chapter, click **Reject** first, to see what no does.')];
        if (built(ctx) > 0) return [...rows, warn('The apply did not wait for you: the lock of step 5 was not on', 'The things are built now. The next time you practise this chapter, check the lock first.')];
        return [...rows, row(true, 'terraform-apply started, and it waits for you'), todo('Your answer at the gate: **Reject**', `${link(g.run, 'Open the run')}. Click **Review deployments**, tick \`prod\`, click **Reject**.`)];
      },
    },
    {
      file: '7-say-yes.md',
      on: ['run:terraform-apply'],
      nudge: gateNudge,
      hint: 'Open the **Actions** tab, click the **terraform-apply** run with the red cross. At the top right click **Re-run jobs > Re-run all jobs**. Wait until the yellow box shows again. Click **Review deployments**, tick `prod`, click **Approve and deploy**.',
      check(ctx) {
        const g = gate(ctx);
        const n = built(ctx);
        return [
          g.approved ? row(true, 'You said **yes**: Approve and deploy') : n > 0 ? warn('The apply ran, but I did not see an approval') : todo('Your answer at the gate: **Approve and deploy**', `${link(g.run, 'Open the run')}. Click **Re-run jobs > Re-run all jobs**. Then **Review deployments**, tick \`prod\`, **Approve and deploy**.`),
          n >= 7 ? row(true, `Terraform built ${n} things. They are in the folder \`world/azure\``) : g.success ? row(false, `Only ${n} things are in \`world/azure\``, 'Both switches must be `true` in `lab.tfvars` on `main`.') : todo('Terraform built the 7 things in `world/azure`'),
        ];
      },
    },
    {
      file: '8-run-the-sync.md',
      on: ['run:cloud-sync', 'comment'],
      hint: 'Actions tab > click **cloud-sync** on the left > click **Run workflow** on the right > click the green **Run workflow** button. Wait for the green tick, open the run and read the table. The answer to the question is in the line about `ServiceAccounts`.',
      check(ctx) {
        const run = runsSince(ctx, 'cloud-sync.yml').find((r) => r.status === 'completed');
        const rows = [];
        if (!run) rows.push(todo('You ran the pipeline cloud-sync', 'Actions tab > cloud-sync > **Run workflow**.'));
        else {
          rows.push(row(run.conclusion === 'success', `You ran ${link(run, 'cloud-sync')}`, 'The run failed. Open it and read the red line.'));
          const s = ctx.json(`${F}/directory/entra/users/sam.rivera.json`);
          rows.push(row(!!s && s.source === 'Windows Server AD', s ? 'Sam is in Entra now. Source: Windows Server AD. On-premises sync enabled: Yes' : 'Sam is not in Entra yet', 'Run cloud-sync again and wait for the green tick.'));
          const names = ctx.dir(`${F}/directory/entra/users`);
          if (s) rows.push(row(!names.includes('svc-backup.json') && !names.includes('tier0-admin-01.json'), '`svc-backup` and `tier0-admin-01` stayed in Active Directory only'));
        }
        const a = ctx.saidLetter();
        if (!a) rows.push(todo('Your answer to the question: A, B or C'));
        else rows.push(row(a === 'B', a === 'B' ? 'Right: its OU is not in the sync scope. That is on purpose.' : `Your answer: ${a}`, 'Open the cloud-sync run and read the line about the OU `ServiceAccounts`.'));
        return rows;
      },
    },
  ],
};
