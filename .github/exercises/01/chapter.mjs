import { row, todo, form, runsSince, link } from '../../robot/checks.mjs';

const F = '01-hr-hires-an-employee';
const CHECK = '.github/workflows/hr-check.yml'; // the pipeline that the learner writes
const sam = (ctx) => form(ctx.file(`${F}/hr/sam-rivera.yml`));
const feedRun = (ctx) => runsSince(ctx, 'hr-feed.yml').find((r) => r.status === 'completed');

export default {
  id: '01',
  folder: F,
  title: 'HR hires an employee',
  intro: `Sam Rivera starts work today as a cloud engineer. In a company that does this well, nobody in IT makes Sam's account by hand and nobody types a password. **HR fills in a record, and a pipeline makes the account.**

In this chapter you are the HR person. You do most of it in the browser, in the folder \`${F}\`. You will watch a GitHub Actions pipeline run and you will read its log. Then you go to VS Code: you read the pipeline's file, you write a pipeline of your own, and you fix a run that is red. That is the skill of this chapter.`,
  real: {
    runbook: 'https://github.com/ChromeData/contoso-health-identity-lab/blob/main/demo/walkdown/01-hr-hires-an-employee.md',
    ask: 'the two words that the Entra provisioning log shows in Sam\'s row: the action and the status.',
    example: '<action>, <status>',
    match: /create.{0,20}success/i,
    // Read from the real lab by tools/lab-check.mjs, on the learner's PC.
    async live(lab) {
      const u = lab.worker();
      if (!u) return [{ ok: false, text: `Entra has no user ${lab.name} yet`, fix: 'Run chapter 1 in the real lab first: HR sends the hire, and the pipeline makes the account.' }];
      const made = lab.provisioning(u).some((r) => r.action === 'create' && r.status === 'success');
      return [
        { ok: true, text: `Entra has the user ${lab.name}` },
        { ok: u.jobTitle === 'Cloud Engineer', text: `Job title in Entra: ${u.jobTitle || 'empty'}`, fix: 'HR must say `Cloud Engineer`. Change it in HR, not in Entra, and run the HR feed again.' },
        { ok: u.department === 'Information Technology', text: `Department in Entra: ${u.department || 'empty'}`, fix: 'HR must say `Information Technology`. Change it in HR and run the HR feed again.' },
        { ok: made, text: made ? 'The provisioning log has the row for Sam: Create, Success' : 'I found no row "Create, Success" for Sam in the provisioning log', fix: 'Open the log yourself: Entra admin center > Enterprise applications > the HR inbound provisioning app > Provisioning logs. When you see the row, comment `/real Create, Success` on the chapter page.' },
      ];
    },
  },
  steps: [
    {
      file: '1-start-the-hire.md',
      on: ['run:hr-feed'],
      hint: 'Open `{{folder}}/hr/sam-rivera.yml`. Click the pencil. On the line `startDate:` type a space and then today\'s date, like this: `startDate: {{today}}`. Click **Commit changes...**, then **Commit changes**.',
      check(ctx) {
        const s = sam(ctx);
        if (!s.startDate) return [todo('Sam has a start date in HR', 'Edit `hr/sam-rivera.yml` and type a date after `startDate:`')];
        const run = feedRun(ctx);
        return [
          row(/^\d{4}-\d{2}-\d{2}$/.test(s.startDate), `Sam's start date in HR is \`${s.startDate}\``, `Write the date like this: \`${ctx.vars.today}\` (year, month, day).`),
          row(!!run, run ? `The pipeline ${link(run, 'hr-feed')} ran after your change` : 'The pipeline hr-feed ran after your change', 'Open the **Actions** tab. Wait until the run named hr-feed has a green tick.'),
        ];
      },
    },
    {
      file: '2-give-sam-a-job.md',
      on: ['run:hr-feed'],
      hint: 'The three lines must be exactly: `department: Information Technology`, `jobTitle: Cloud Engineer`, `manager: Joan Ferris`. Capital letters matter. Then commit, and wait for the hr-feed run.',
      check(ctx) {
        const s = sam(ctx);
        if (!s.department && !s.jobTitle && !s.manager) return [todo('Sam has a job in HR', 'Edit `hr/sam-rivera.yml` again and fill the three lines under `# Job`.')];
        const ad = ctx.json(`${F}/directory/ad/Workforce/sam.rivera.json`);
        const entra = ctx.json(`${F}/directory/entra/users/sam.rivera.json`);
        const run = feedRun(ctx);
        return [
          row(s.department === 'Information Technology', `Department in HR: \`${s.department || 'empty'}\``, 'It must be exactly `Information Technology`.'),
          row(s.jobTitle === 'Cloud Engineer', `Job title in HR: \`${s.jobTitle || 'empty'}\``, 'It must be exactly `Cloud Engineer`. The access rules of chapter 3 match on these exact words.'),
          row(s.manager === 'Joan Ferris', `Manager in HR: \`${s.manager || 'empty'}\``, 'It must be exactly `Joan Ferris`.'),
          row(!!ad && ad.title === s.jobTitle, ad ? `Active Directory has Sam's account (${ad.title})` : 'Active Directory has no account for Sam yet', `The pipeline held Sam back. ${link(run, 'Open the newest hr-feed run')} and read the line that starts with **Held**.`),
          row(!!entra && entra.onPremisesSyncEnabled === true, entra ? 'Entra has Sam too. Source: Windows Server AD' : 'Entra has no user Sam yet', 'Entra gets the account from Active Directory after the pipeline. Wait for the green tick.'),
        ];
      },
    },
    {
      file: '3-read-the-log.md',
      on: ['comment'],
      hint: 'Actions tab > click **hr-feed** on the left > click the newest run > click the box **Send HR changes** > click the line **Read the HR records and send the changes**. The line you need starts with the word `SEND`. Copy the whole line and paste it here as a comment.',
      check(ctx) {
        if (!ctx.said().length) return [todo('You pasted the line that starts with `SEND` from the log')];
        return [row(ctx.saidMatch(/SEND\s+hire Sam Rivera, Cloud Engineer \(Information Technology\)/i), 'You found the line in the log: `SEND  hire Sam Rivera, Cloud Engineer (Information Technology)`', 'That is not the line. It starts with `SEND` and it has Sam\'s name in it. Copy the whole line.')];
      },
    },
    {
      file: '4-the-pipeline-in-vs-code.md',
      on: ['comment', 'run:hr-feed'],
      hint: 'In `hr-feed.yml`, find the step with the name `Cloud Sync`. One line of that step starts with `if:`. A step with an `if:` line runs only when the line is true, and in a dry run this one is not true. Comment the number of that line.\n\nNo run by hand yet? In VS Code: GitHub Actions icon > **Workflows** > hold the mouse on **hr-feed** > the **play** button > **Enter** > **Enter**.',
      check(ctx) {
        const lines = (ctx.file('.github/workflows/hr-feed.yml') || '').split(/\r?\n/);
        const at = (re, from = 0) => lines.findIndex((l, n) => n >= from && re.test(l)) + 1; // a line number, or 0
        const stepLine = at(/^\s*- name:\s*Cloud Sync/);
        const ifLine = stepLine ? at(/^\s*if:/, stepLine) : 0;
        const jobIf = at(/^ {4}if:/);
        const byHand = runsSince(ctx, 'hr-feed.yml').filter((r) => r.event === 'workflow_dispatch' && r.created_at >= (ctx.state.stepAt || ''));
        const done = byHand.find((r) => r.status === 'completed');
        const rows = [];
        if (done) rows.push(row(done.conclusion === 'success', done.conclusion === 'success' ? `You started ${link(done, 'a run of hr-feed')} by hand, and you saw its steps` : 'The run that you started stopped with an error', `${link(done, 'Open the run')} and read the red line.`));
        else rows.push(todo(byHand.length ? 'The run that you started is in work' : 'You started a run of hr-feed by hand (the play button in VS Code)', byHand.length ? 'Wait for the green tick.' : 'Part D of the step: hold the mouse on **hr-feed**, click the **play** button, press **Enter** two times.'));
        const n = ctx.saidNumber();
        if (n === null) rows.push(todo('Your answer: the number of the line that made the step **Cloud Sync** not run'));
        else if (!ifLine) rows.push(row(true, `Your answer: line ${n}`));
        else {
          const tip = n === jobIf ? 'That `if:` is for the whole job. Look for the `if:` in the step **Cloud Sync**.'
            : n >= stepLine && n <= ifLine + 1 ? 'Close: that line is in the right step. One line of that step decides if the step runs. It starts with `if:`.'
            : 'Find the step with the name **Cloud Sync** in the file. One line of that step starts with `if:`.';
          rows.push(row(n === ifLine, n === ifLine ? `Right: line ${n}, \`${lines[n - 1].trim()}\`. A step with an \`if:\` line runs only when the line is true. In a dry run it is not true, so the step did not run.` : `Your answer: line ${n}`, tip));
        }
        return rows;
      },
    },
    {
      file: '5-write-your-own-pipeline.md',
      on: ['push', 'run:hr-check'],
      hint: 'The file is `.github/workflows/hr-check.yml`. It has four parts: `name:`, `on:`, `jobs:` and, in the job, `steps:`. Compare your file with the four parts in the step, line by line, and count the spaces at the start of each line. Then save, and in the terminal: `git add .github/workflows/hr-check.yml`, `git commit -m "Add the hr-check pipeline"`, `git push`.',
      check(ctx) {
        const text = ctx.file(CHECK);
        if (text === null) return [todo('Your file `.github/workflows/hr-check.yml` is on GitHub', 'Make the file in the folder `.github/workflows`, then commit and push.')];
        const since = ctx.state.stepAt || ctx.state.startedAt;
        const last = ctx.fileCommits(CHECK)[0];
        const fresh = !!last && last.commit.committer.date >= since;
        const parts = [
          [/^name:\s*hr-check\s*$/m, 'the first line `name: hr-check`'],
          [/^on:\s*$/m, 'the line `on:` with no space in front of it'],
          [/^ +push:\s*$/m, '`push:` under `on:`'],
          [/^ +pull_request:\s*$/m, '`pull_request:` under `on:`'],
          [/^jobs:\s*$/m, 'the line `jobs:` with no space in front of it'],
          [/^ +runs-on:\s*ubuntu-latest\s*$/m, '`runs-on: ubuntu-latest`'],
          [/^ +steps:\s*$/m, '`steps:`'],
          [/uses:\s*actions\/checkout@v\d+/, 'the step with `uses: actions/checkout@v4`'],
          [/uses:\s*actions\/setup-node@v\d+/, 'the step with `uses: actions/setup-node@v4`'],
          [/node-version:\s*['"]?22/, '`node-version: 22` under `with:`'],
          [/run:\s*node\s+\.github\/sim\/hr-check\.mjs\s+\S+\/hr\b/, `the step with \`run: node .github/sim/hr-check.mjs ${F}/hr\``],
        ];
        const missing = parts.filter(([re]) => !re.test(text)).map(([, words]) => words);
        const rows = [
          row(fresh, fresh ? 'Your file `.github/workflows/hr-check.yml` is on GitHub' : 'The file `hr-check.yml` on GitHub is from an earlier run of this chapter', 'Remove it first: delete the file in VS Code, then `git add .github/workflows`, `git commit -m "Remove the old hr-check"`, `git push`. Then make the file again, from part A.'),
          row(!missing.length, missing.length ? `Your pipeline does not have all its parts yet (${missing.length} missing)` : 'Your pipeline has its four parts: the name, when it runs, the job, the steps', `I do not see: ${missing.slice(0, 3).join('; ')}. Fix the file, save, commit and push.`),
        ];
        if (!fresh || missing.length) return rows;
        const mine = ctx.runs('hr-check.yml').filter((r) => r.created_at >= since);
        const done = mine.find((r) => r.status === 'completed');
        if (!done) rows.push(todo(mine.length ? 'The first run of your pipeline is in work' : 'Your push started the first run of your pipeline', mine.length ? 'Watch it in VS Code: GitHub Actions icon > Refresh.' : 'It starts some seconds after `git push`.'));
        else rows.push(row(done.conclusion === 'success', done.conclusion === 'success' ? `${link(done, 'The run')} is green: a machine checked all the HR records, and no person started it` : 'The run of your pipeline is red', `${link(done, 'Open the run')} and read the red line. If it says "Invalid workflow file", count the spaces at the start of the line that it names.`));
        return rows;
      },
    },
    {
      file: '6-make-it-red-then-fix-it.md',
      on: ['push', 'run:hr-check', 'comment'],
      hint: 'Three things, in order. 1: a bad date in `{{folder}}/hr/sofia-reyes.yml` (`startDate: 19 October`), then `git add`, `git commit`, `git push`. 2: open the red run of hr-check, find the line that starts with `FAIL`, paste it here. 3: put the date back (`startDate: 2026-10-19`), then add, commit and push again.',
      check(ctx) {
        const since = ctx.state.stepAt || ctx.state.startedAt;
        const done = ctx.runs('hr-check.yml').filter((r) => r.created_at >= since && r.status === 'completed'); // newest first
        const red = [...done].reverse().find((r) => r.conclusion === 'failure');
        const rows = [red ? row(true, `You pushed a bad record, and ${link(red, 'the check went red')}`) : todo('You pushed a bad record, and the check went red', 'Part A of the step. The run needs about 20 seconds.')];
        if (!ctx.said().length) rows.push(todo('You pasted the line that starts with `FAIL` from the log'));
        else rows.push(row(ctx.saidMatch(/FAIL\s+\S+\.yml\s*:/i), 'You read the log and found the reason: the `FAIL` line', 'That is not the line. It starts with `FAIL` and it has the name of the file in it. Copy the whole line.'));
        const green = red && done[0].conclusion === 'success' && done[0].created_at > red.created_at;
        rows.push(green ? row(true, `You fixed the record, and ${link(done[0], 'the check is green again')}`) : todo('You fixed the record, and the check is green again', red ? 'Part C of the step: put the date back, then add, commit and push.' : undefined));
        return rows;
      },
    },
    {
      file: '7-who-typed-the-password.md',
      on: ['comment'],
      hint: 'Open `{{folder}}/directory/ad/Workforce/sam.rivera.json` and read the lines `createdBy` and `password`. Then click **History** (top right of the file) and look at who made the commit.',
      check(ctx) {
        const a = ctx.saidLetter();
        if (!a) return [todo('Your answer: one letter, A, B or C')];
        const why = { A: 'HR never saw a password. Look at the HR record: it has no password line at all.', B: 'The help desk did not make this account. Open the file and read the line `createdBy`.', D: 'Answer with A, B or C.' };
        return [row(a === 'C', a === 'C' ? 'Right: **nobody** typed a password. The pipeline made the account.' : `Your answer: ${a}`, why[a])];
      },
    },
  ],
};
