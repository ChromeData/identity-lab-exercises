import { row, todo, warn, runsSince, link, branchRows, gate, gateNudge } from '../../robot/checks.mjs';

const F = '03-access-on-day-one';
const TFV = `${F}/infra/lab.tfvars`;
const packages = (ctx) => ctx.dir(`${F}/world/entra/access-packages`).filter((f) => f.endsWith('.json')).length;

export default {
  id: '03',
  folder: F,
  branch: 'kan-03-governance',
  cleanBranches: (state) => Array.from({ length: state.run }, (_, i) => `kan-03-governance${i ? `-${i + 1}` : ''}`),
  title: 'Access on day one',
  intro: `Sam has an account. An account alone opens no door. On day one Sam needs the apps of a cloud engineer, and nobody should have to ask for them.

The answer is **birthright access**: the job title that HR wrote decides which **access package** a worker gets. An access package is a bundle of apps for one job.

In this chapter you turn that on with the same flow as chapter 2, this time with less help. Then you run the assignment, find out why one worker got nothing, and send Sam to AWS.`,
  real: {
    runbook: 'https://github.com/ChromeData/contoso-health-identity-lab/blob/main/demo/walkdown/03-access-on-day-one.md',
    ask: 'the name of the access package that **My Access** shows as active for Sam.',
    example: '<the name of the package>',
    match: /IT\s*-?\s*Cloud Engineering Apps/i,
    // Read from the real lab by tools/lab-check.mjs, on the learner's PC.
    async live(lab) {
      const u = lab.worker();
      if (!u) return [{ ok: false, text: `Entra has no user ${lab.name} yet`, fix: 'Run chapters 1 to 3 in the real lab first.' }];
      const mine = lab.packages(u);
      const want = mine.filter((p) => /IT\s*-?\s*Cloud Engineering Apps/i.test(p.name));
      const active = want.some((p) => p.state === 'delivered');
      return [
        { ok: true, text: `Entra has the user ${lab.name}` },
        { ok: want.length > 0, text: want.length ? 'Sam has the access package "IT - Cloud Engineering Apps"' : `Sam does not have the package "IT - Cloud Engineering Apps" (packages now: ${mine.map((p) => p.name).join(', ') || 'none'})`, fix: 'The rule matches on the job title. Check that HR says `Cloud Engineer`, then wait for the automatic assignment, or run it from the runbook.' },
        ...(want.length ? [{ ok: active, text: active ? 'The package is active (state: Delivered)' : `The package is not active yet (state: ${want.map((p) => p.state).join(', ') || 'none'})`, fix: 'Wait a few minutes: Entra delivers the package after it assigns it. Then run this check again.' }] : []),
      ];
    },
  },
  steps: [
    {
      file: '1-the-flow-alone.md',
      on: ['pull_request', 'push'],
      hint: 'The five commands, in order:\n\n```\ngit fetch origin\ngit switch -c {{branch}} origin/main\n```\n\nChange `enable_governance = false` to `true` in `{{folder}}/infra/lab.tfvars` and save. Then:\n\n```\ngit add {{folder}}/infra/lab.tfvars\ngit commit -m "KAN-3: turn on governance"\ngit push -u origin {{branch}}\n```\n\nThen open {{repo_url}} and click **Compare & pull request** > **Create pull request**.',
      check(ctx) {
        const { rows } = branchRows(ctx, TFV, { enable_governance: 'true' });
        if (ctx.branchExists(ctx.branch)) {
          const top = ctx.commits(ctx.branch)[0];
          const subject = top ? top.commit.message.split('\n')[0] : '';
          rows.splice(1, 0, row(/^KAN-3\b/i.test(subject), `The commit message is "${subject}"`, 'It must start with the ticket number `KAN-3:`. Fix it: `git commit --amend -m "KAN-3: turn on governance"` then `git push --force-with-lease`.'));
        }
        return rows;
      },
    },
    {
      file: '2-plan-merge-approve.md',
      on: ['comment', 'run:terraform-apply', 'merged'],
      nudge: gateNudge,
      hint: 'Read the comment **What this change would do** on your pull request and comment the number here. Then **Merge pull request** > **Confirm merge**. Then Actions > terraform-apply > **Review deployments** > tick `prod` > **Approve and deploy**.',
      check(ctx) {
        const rows = [];
        const n = ctx.saidNumber();
        if (n === null) rows.push(todo('Your answer: how many things would the plan add? Comment the number.'));
        else rows.push(row(n === 4, n === 4 ? 'Right: the plan adds **4** things: 1 catalog and 3 access packages' : `Your answer: ${n}`, 'Open the pull request and read the bold line that starts with `Plan:`.'));
        const pr = ctx.prs(ctx.branch).find((p) => p.merged_at);
        rows.push(pr ? row(true, `Pull request #${pr.number} is merged`) : todo('The pull request is merged', 'Read the plan first. Then **Merge pull request** > **Confirm merge**.'));
        if (!pr) return rows;
        const g = gate(ctx);
        const built = packages(ctx);
        if (built >= 3) rows.push(g.approved ? row(true, 'You approved the apply, and Terraform built the catalog and the 3 access packages') : warn('The 3 access packages are built, but the apply did not wait for you', 'The lock is missing. Do chapter 2, step 5, one time: Settings > Environments > `prod` > Required reviewers.'));
        else rows.push(todo('You approved the apply, and the access packages are built', g.run ? `${link(g.run, 'Open the run')}. Click **Review deployments**, tick \`prod\`, **Approve and deploy**.` : 'The apply starts a few seconds after the merge.'));
        return rows;
      },
    },
    {
      file: '3-look-first-then-do.md',
      on: ['run:auto-assign'],
      hint: 'Actions tab > **auto-assign** on the left > **Run workflow** > leave the mode on `dry-run` > green **Run workflow**. Open the run and read the table. Then do it one more time and set the mode to `execute`.',
      check(ctx) {
        const log = ctx.json(`${F}/.runs/auto-assign.json`) || [];
        const dry = log.findIndex((e) => e.mode === 'dry-run');
        const exe = log.findIndex((e) => e.mode === 'execute');
        const failed = runsSince(ctx, 'auto-assign.yml').find((r) => r.status === 'completed');
        if (!log.length && failed && failed.conclusion !== 'success') return [row(false, 'The pipeline auto-assign stopped', `${link(failed, 'Open the run')} and read the red line.`)];
        const rows = [dry >= 0 ? row(true, 'You looked first: a dry run') : todo('A dry run first (mode `dry-run`)')];
        if (exe < 0) rows.push(todo('Then the real run (mode `execute`)'));
        else {
          rows.push(dry >= 0 && dry < exe ? row(true, 'Then you did it: execute') : warn('You ran `execute` before a dry run', 'It worked. In the real lab the rule is: dry run first, read it, then execute.'));
          const s = ctx.json(`${F}/world/entra/assignments/sam.rivera.json`);
          rows.push(row(!!s, s ? `Sam has the package "${s.package}". Nobody asked for it and nobody approved it.` : 'Sam has no package yet', 'Run auto-assign with the mode `execute`.'));
        }
        return rows;
      },
    },
    {
      file: '4-why-did-ana-get-nothing.md',
      on: ['comment'],
      hint: 'Open the newest auto-assign run and find the line about Ana Lima. Then open `{{folder}}/access/birthright-rules.json` and compare the words of the rule with the words in the run, letter by letter.',
      check(ctx) {
        const a = ctx.saidLetter();
        if (!a) return [todo('Your answer: one letter, A, B or C')];
        const why = { A: 'The rule file is fine: it worked for Sam and for the nurses.', C: 'These packages are birthright: nobody asks for them. Read the line about Ana in the run again.', D: 'Answer with A, B or C.' };
        return [row(a === 'B', a === 'B' ? 'Right: HR wrote "Cloud Eng", and the rule says "Cloud Engineer". The fix is in HR, not in the rule.' : `Your answer: ${a}`, why[a])];
      },
    },
    {
      file: '5-send-sam-to-aws.md',
      on: ['run:provision-on-demand'],
      hint: 'Actions tab > **provision-on-demand** > **Run workflow** > the box says `sam.rivera` > green **Run workflow**. Open the run and read the four stages. Then run it one more time with `ana.lima` in the box.',
      check(ctx) {
        const log = ctx.json(`${F}/.runs/provision.json`) || [];
        const s = ctx.json(`${F}/world/aws/identity-center/users/sam.rivera.json`);
        const samSkipped = log.some((e) => e.user === 'sam.rivera' && e.outcome === 'skipped');
        return [
          s ? row(true, 'Sam is in AWS. The four stages said: import, scope, match, create') : samSkipped ? row(false, 'Sam was skipped at the Scope stage', 'Sam has no package yet. Go back to the auto-assign pipeline and run it with the mode `execute`.') : todo('You sent `sam.rivera` to AWS'),
          log.some((e) => e.user === 'ana.lima' && e.outcome === 'skipped') ? row(true, 'You tried Ana too: **Scope: Skipped**. No package, so nothing was sent.') : todo('You tried `ana.lima` too, and you read what the Scope stage says'),
        ];
      },
    },
  ],
};
