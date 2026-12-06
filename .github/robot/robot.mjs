#!/usr/bin/env node
// =============================================================================
// robot.mjs - Badge, the robot that runs the exercises
// -----------------------------------------------------------------------------
// One workflow (.github/workflows/robot.yml) starts this script on each event
// in the repository. The script:
//   1. finds the open exercise issue and reads its state (a hidden note in the
//      issue text),
//   2. records what the event tells it (a report from your PC, a comment),
//   3. checks the current step against the REAL state of the repository,
//   4. writes the result in the issue and, on a pass, posts the next step.
// A chapter is data: .github/exercises/<id>/chapter.mjs + steps/*.md.
// =============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const REPO = process.env.GITHUB_REPOSITORY;
const [OWNER, REPO_NAME] = REPO.split('/');
const EVENT = process.env.GITHUB_EVENT_NAME;
const payload = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
const ROOT = process.cwd();
const EXDIR = path.join(ROOT, '.github', 'exercises');
const PROGRESS = path.join(ROOT, '.github', 'robot', 'progress.json');
const LAB = 'https://github.com/ChromeData/contoso-health-identity-lab';
const img = (name, h = 110) => `<img src="https://github.com/${REPO}/blob/main/.github/robot/images/badge-${name}.png?raw=true" align="right" height="${h}" alt="Badge, the lab's door badge">`;
const log = (...a) => console.log('[robot]', ...a);

// ---------------------------------------------------------------- GitHub API
function sh(cmd, args, opts = {}) {
  return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024, ...opts });
}
const wait = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
function api(pathname, { method = 'GET', body, quiet = false, retry = true } = {}) {
  const args = ['api', '-X', method, pathname, '-H', 'X-GitHub-Api-Version: 2022-11-28'];
  let input;
  if (body !== undefined) { args.push('--input', '-'); input = JSON.stringify(body); }
  for (let attempt = 1; ; attempt++) {
    try {
      const out = sh('gh', args, { input });
      return out.trim() ? JSON.parse(out) : null;
    } catch (e) {
      const text = (e.stderr || e.message || '').toString().trim();
      // GitHub has a bad moment now and then (HTTP 500 to 504). Wait, then try again.
      if (retry && attempt < 3 && /HTTP 50[0234]/.test(text)) { log(`${method} ${pathname}: ${text.slice(0, 80)}; try ${attempt + 1}`); wait(attempt * 3000); continue; }
      if (quiet) return null;
      throw new Error(`${method} ${pathname}: ${text.slice(0, 300)}`);
    }
  }
}
const R = `repos/${REPO}`;

// The learner's comments on the exercise issue since a moment in time, oldest
// first. Commands (/check, /hint) are not answers.
function answersSince(issue, since) {
  const list = api(`${R}/issues/${issue.number}/comments?since=${encodeURIComponent(since)}&per_page=100`, { quiet: true }) || [];
  const out = [];
  for (const c of list) {
    if (c.user?.type === 'Bot' || !['OWNER', 'COLLABORATOR', 'MEMBER'].includes(c.author_association)) continue;
    if (c.created_at < since) continue;
    const text = (c.body || '').trim();
    const m = /^\/([a-z]+)\b\s*([\s\S]*)$/i.exec(text);
    if (m && !['answer', 'proof'].includes(m[1].toLowerCase())) continue;
    const words = (m ? m[2] : text).trim();
    if (words) out.push(words.slice(0, 800));
  }
  return out.slice(-12);
}

// ------------------------------------------------------------------- chapters
function chapterIds() {
  return fs.readdirSync(EXDIR).filter((d) => /^\d\d$/.test(d)).sort();
}
async function loadChapter(id) {
  const file = path.join(EXDIR, id, 'chapter.mjs');
  if (!fs.existsSync(file)) return null;
  const mod = await import(pathToFileURL(file).href);
  return mod.default;
}
function stepText(chapter, name, vars) {
  const raw = fs.readFileSync(path.join(EXDIR, chapter.id, 'steps', name), 'utf8');
  return fill(raw, vars);
}
function fill(text, vars) {
  return text.replace(/\{\{\s*([a-z_]+)(?::([a-z-]+))?\s*\}\}/g, (m, key, arg) => {
    if (key === 'img') return img(arg);
    return vars[key] !== undefined ? String(vars[key]) : m;
  });
}
function today() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
}
function varsFor(chapter, state, issue) {
  const suffix = state.run > 1 ? `-${state.run}` : '';
  return {
    login: OWNER,
    repo: REPO,
    repo_name: REPO_NAME,
    repo_url: `https://github.com/${REPO}`,
    clone_url: `https://github.com/${REPO}.git`,
    issue_url: issue ? issue.html_url : '',
    folder: chapter.folder,
    branch: (chapter.branch || '') + suffix,
    today: today(),
    lab: LAB,
    run: state.run,
  };
}

// ---------------------------------------------------------------------- state
const STATE_RE = /\n*<!-- robot-state ([A-Za-z0-9+/=]+) -->/;
function readState(body) {
  const m = STATE_RE.exec(body || '');
  if (!m) return null;
  try { return JSON.parse(Buffer.from(m[1], 'base64').toString('utf8')); } catch { return null; }
}
function saveState(issue, state) {
  const packed = Buffer.from(JSON.stringify(state), 'utf8').toString('base64');
  const body = (issue.body || '').replace(STATE_RE, '').trimEnd() + `\n\n<!-- robot-state ${packed} -->`;
  issue.body = body;
  api(`${R}/issues/${issue.number}`, { method: 'PATCH', body: { body } });
}
function openExerciseIssue() {
  const list = api(`${R}/issues?state=open&labels=exercise&per_page=20`) || [];
  return list.find((i) => !i.pull_request && readState(i.body)) || null;
}
function readProgress() {
  try { return JSON.parse(fs.readFileSync(PROGRESS, 'utf8')); } catch { return { started: false, chapters: {} }; }
}

// --------------------------------------------------------------------- git
function git(...args) { return sh('git', args).trim(); }
function commitAndPush(message) {
  git('config', 'user.name', 'github-actions[bot]');
  git('config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com');
  git('add', '-A');
  if (!git('status', '--porcelain')) return false;
  git('commit', '-q', '-m', message);
  for (let i = 0; i < 5; i++) {
    try { git('push', '-q', 'origin', 'HEAD:main'); return true; } catch (e) {
      log('push failed, pulling and trying again');
      try { git('pull', '-q', '--rebase', 'origin', 'main'); } catch (e2) { log('pull failed', e2.message); }
    }
  }
  throw new Error('could not push to main');
}
function syncMain() {
  try { git('pull', '-q', '--rebase', 'origin', 'main'); } catch (e) { log('pull:', e.message.slice(0, 200)); }
}

// ----------------------------------------------------------------- messages
function comment(issue, body) {
  return api(`${R}/issues/${issue.number}/comments`, { method: 'POST', body: { body } });
}
function showStatus(issue, state, body) {
  if (state.statusComment) {
    const ok = api(`${R}/issues/comments/${state.statusComment}`, { method: 'PATCH', body: { body }, quiet: true });
    if (ok) return;
  }
  state.statusComment = comment(issue, body).id;
}
const WATCHING = () => `${img('watch', 90)}\n\nDo the step above. I watch in the background and I answer here when I see your work. 👀\n\n<sub>Nothing after a minute? Comment <code>/check</code> and I look again.</sub>`;

function resultTable(state, step, rows, verdict) {
  const open = rows.filter((r) => r.todo).length;
  const done = rows.some((r) => r.ok === true);
  const head = {
    pass: `## Step ${state.step}: passed ✅\n\n${img('cheer', 110)}\n\nNice work. Here is what I checked:`,
    todo: `## Step ${state.step}: keep going ⏳\n\n${img('check', 100)}\n\n${done ? 'Good so far. ' : ''}${open > 1 ? `${open} parts are left:` : 'One part is left:'}`,
    fail: `## Step ${state.step}: not yet ❌\n\n${img('oops', 100)}\n\nNo problem. One thing is not right yet. Fix it and I check again.`,
  }[verdict];
  const mark = (r) => (r.todo ? '⬜' : r.ok ? (r.warn ? '⚠️' : '✅') : '❌');
  const lines = rows.map((r) => `| ${mark(r)} | ${r.text}${r.tip && (r.ok === false || r.todo || r.warn) ? `<br>💡 ${r.tip}` : ''} |`);
  const tries = verdict === 'fail' && (state.attempts[state.step] || 0) > 1 ? `\n\n<sub>Try ${state.attempts[state.step]}. Stuck? Comment <code>/hint</code>.</sub>` : '';
  return `${head}\n\n| | What I looked at |\n|---|---|\n${lines.join('\n')}${tries}`;
}

const CHAPTERS = {};
function board(progress, active) {
  const rows = [];
  for (const id of chapterIds()) {
    const c = CHAPTERS[id];
    const p = progress.chapters[id] || {};
    const done = p.practice ? `✅ ${p.practice > 1 ? `${p.practice} times` : 'done'}` : '';
    const now = active && active.chapter === id ? `▶️ [open now](${active.url})` : '';
    const practice = [done, now].filter(Boolean).join(' · ') || '⬜';
    const real = c.real ? (p.real ? '✅ done' : '⬜') : 'none';
    rows.push(`| ${Number(id)} | ${c.title} | ${practice} | ${real} |`);
  }
  return `| # | Chapter | Easy version | Real lab |\n|---|---|---|---|\n${rows.join('\n')}`;
}
function writeReadme(progress, active) {
  const button = active
    ? `[![Go to the exercise](https://img.shields.io/badge/Go%20to%20the%20exercise-%E2%86%92-1E7F5C?style=for-the-badge&labelColor=166349)](${active.url})`
    : 'No exercise is open. Open the last exercise issue and comment `/next` or `/again`.';
  const text = `# Identity lab exercises

${img('wave', 170)}

Hey @${OWNER}! I am Badge. Your copy is ready.

Each chapter of the [Contoso Health Identity Lab](${LAB}) has an easy version here. Do the easy version first. Do it again until it is boring. Then do the real chapter in the lab.

${button}

## Your progress

${board(progress, active)}

## How it works

- I write each step in an issue. You do the step. I check your work and I post the next step.
- Comment \`/check\` if I am slow, \`/hint\` if you are stuck.
- After a chapter: comment \`/again\` to do it one more time, or \`/next\` for the next chapter.
- After you run the real chapter in the lab: comment \`/real\` and the proof that the chapter asks for.

<sub>Self-paced. Stop when you want. Your place is saved in the issue.</sub>
`;
  fs.writeFileSync(path.join(ROOT, 'README.md'), text);
}

// ------------------------------------------------------------ chapter start
function rootCommit() { return git('rev-list', '--max-parents=0', 'HEAD').split('\n').pop(); }

async function startChapter(id, { again = false } = {}) {
  const chapter = await loadChapter(id);
  if (!chapter) throw new Error(`no chapter ${id}`);
  syncMain();
  const progress = readProgress();
  const p = (progress.chapters[id] ||= {});
  p.runs = (p.runs || 0) + 1;
  const state = { v: 1, chapter: id, run: p.runs, startedAt: new Date().toISOString(), step: 1, facts: [], said: [], attempts: {}, statusComment: null };

  // close an exercise that is still open (one exercise at a time)
  const old = openExerciseIssue();
  if (old) {
    comment(old, `${img('wave', 80)}\n\nI closed this one because a new exercise started. You can come back to it: comment \`/again\` here.`);
    api(`${R}/issues/${old.number}`, { method: 'PATCH', body: { state: 'closed', state_reason: 'not_planned' } });
  }

  // put the chapter's folder back to its first state, and remove old branches
  if (p.runs > 1 || again) {
    const root = rootCommit();
    try { git('rm', '-r', '-q', '--ignore-unmatch', '--', chapter.folder); } catch (e) { log('rm:', e.message.slice(0, 200)); }
    fs.rmSync(path.join(ROOT, chapter.folder), { recursive: true, force: true });
    git('checkout', root, '--', chapter.folder);
  }
  for (const b of chapter.cleanBranches ? chapter.cleanBranches(state) : []) {
    for (const pr of api(`${R}/pulls?state=open&head=${OWNER}:${b}`, { quiet: true }) || []) {
      api(`${R}/pulls/${pr.number}`, { method: 'PATCH', body: { state: 'closed' }, quiet: true });
    }
    api(`${R}/git/refs/heads/${b}`, { method: 'DELETE', quiet: true });
  }

  api(`${R}/labels`, { method: 'POST', body: { name: 'exercise', color: '1E7F5C', description: 'A hands-on exercise with Badge' }, quiet: true });
  const title = `Chapter ${Number(id)}: ${chapter.title}${state.run > 1 ? ` (run ${state.run})` : ''}`;
  const welcome = `## ${title}

${img('wave', 130)}

👋 Hey @${OWNER}! I am Badge, the door badge of this lab. I check your work.

${chapter.intro}

**How this works**

- I post one step at a time, below. You do it. I check it and I tell you what I saw.
- Then I post the next step. ${chapter.steps.length} steps in this chapter.
- Stuck? Comment \`/hint\`. Think I missed your work? Comment \`/check\`.

Good luck. Take your time.

<sub>- Badge</sub>`;
  const make = (retry) => api(`${R}/issues`, { method: 'POST', body: { title, body: welcome, labels: ['exercise'] }, retry });
  let issue;
  try { issue = make(false); } catch (e) {
    // GitHub can answer "error" and make the issue all the same. Look for it
    // before a second try, so that there are not two issues.
    log('issue:', e.message.slice(0, 120));
    wait(4000);
    issue = (api(`${R}/issues?state=open&labels=exercise&per_page=10`, { quiet: true }) || [])
      .find((i) => i.title === title && !i.pull_request && !readState(i.body) && Date.now() - Date.parse(i.created_at) < 120000) || make(true);
  }
  progress.started = true;
  fs.writeFileSync(PROGRESS, JSON.stringify(progress, null, 2) + '\n');
  writeReadme(progress, { chapter: id, step: 1, url: issue.html_url });
  commitAndPush(`Start chapter ${Number(id)}${state.run > 1 ? ` (run ${state.run})` : ''}`);
  postStep(issue, state, chapter);
  saveState(issue, state);
  log(`started chapter ${id} run ${state.run} in issue #${issue.number}`);
  return { issue, state, chapter };
}

function postStep(issue, state, chapter) {
  const step = chapter.steps[state.step - 1];
  // The step starts when its text goes up: an answer that comes one second
  // later counts. Whole seconds, the same as GitHub's own times.
  const at = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  comment(issue, stepText(chapter, step.file, varsFor(chapter, state, issue)));
  state.statusComment = comment(issue, WATCHING()).id;
  state.said = [];
  state.seenGood = 0;
  state.stepAt = at;
}

async function finishChapter(issue, state, chapter) {
  syncMain();
  const progress = readProgress();
  const p = (progress.chapters[state.chapter] ||= {});
  p.practice = (p.practice || 0) + 1;
  const ids = chapterIds();
  const next = ids[ids.indexOf(state.chapter) + 1];
  const nextChapter = next ? await loadChapter(next) : null;
  const vars = varsFor(chapter, state, issue);
  const whatNext = `---

### What now?

- **Do it again.** One time is not enough. Comment \`/again\` and I set the chapter back to the start. Do it until you need no help.
${nextChapter ? `- **Next chapter.** Comment \`/next\` and I open chapter ${Number(next)}: ${nextChapter.title}.` : '- **That was the last chapter that is ready.** More chapters come later.'}
${chapter.real ? `- **The real one.** When the lab is on, run the real chapter with [its runbook](${chapter.real.runbook}). Then let me check it: on your PC, in the folder of your copy, type \`node tools/lab-check.mjs ${Number(state.chapter)}\` and I read the real lab myself (read only). No lab sign-in on that PC? Comment \`/real\` and ${chapter.real.ask} Like this: \`/real ${chapter.real.example}\`` : ''}`;
  comment(issue, `${stepText(chapter, 'x-review.md', vars)}\n\n${whatNext}`);
  api(`${R}/issues/${issue.number}`, { method: 'PATCH', body: { state: 'closed', state_reason: 'completed' } });
  state.done = true;
  fs.writeFileSync(PROGRESS, JSON.stringify(progress, null, 2) + '\n');
  writeReadme(progress, null);
  commitAndPush(`Chapter ${Number(state.chapter)} finished`);
}

// ------------------------------------------------------------- the real lab
// Tick "Real lab" for a chapter on the progress board.
function markReal(id) {
  syncMain();
  const progress = readProgress();
  (progress.chapters[id] ||= {}).real = true;
  fs.writeFileSync(PROGRESS, JSON.stringify(progress, null, 2) + '\n');
  const open = openExerciseIssue();
  const os = open ? readState(open.body) : null;
  writeReadme(progress, open ? { chapter: os.chapter, step: os.step, url: open.html_url } : null);
  commitAndPush(`Chapter ${Number(id)}: real lab done`);
}
// The result of tools/lab-check.mjs: the learner's PC read the real lab.
async function labCheck(fact) {
  const id = String(fact.chapter || '').padStart(2, '0');
  const chapter = await loadChapter(id);
  const checks = Array.isArray(fact.checks) ? fact.checks.slice(0, 12) : [];
  if (!chapter?.real || !checks.length) { log('lab-check: nothing to do'); return; }
  const all = checks.every((c) => c.ok);
  const clean = (t) => String(t || '').replace(/[|\r\n]/g, ' ').slice(0, 300);
  const table = ['| | I read this from the real lab |', '|---|---|', ...checks.map((c) => `| ${c.ok ? '✅' : '⬜'} | ${clean(c.text)}${c.ok || !c.fix ? '' : `<br><sub>${clean(c.fix)}</sub>`} |`)].join('\n');
  const list = api(`${R}/issues?state=all&labels=exercise&per_page=50&sort=created&direction=desc`, { quiet: true }) || [];
  const target = list.find((i) => !i.pull_request && readState(i.body)?.chapter === id);
  const marker = fact.id ? `<!-- lab-check ${String(fact.id).replace(/[^a-z0-9-]/gi, '')} -->` : '';
  if (marker && target) {
    const said = api(`${R}/issues/${target.number}/comments?per_page=100&since=${encodeURIComponent(new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString())}`, { quiet: true }) || [];
    if (said.some((c) => (c.body || '').includes(marker))) { log(`lab-check ${fact.id}: answered before`); return; }
  }
  if (all && !readProgress().chapters[id]?.real) markReal(id);
  if (!target) { log(`lab-check: chapter ${id} ${all ? 'passed' : 'not yet'}, no chapter issue to write in`); return; }
  if (all) comment(target, `${marker}${img('grad', 110)}\n\n## The real one: done ✅\n\nYour PC read the real lab, and all of it is right. You ran chapter ${Number(id)} in the real lab. I marked it on your [progress board](https://github.com/${REPO}#your-progress).\n\n${table}`);
  else comment(target, `${marker}${img('watch', 90)}\n\n## The real one: not yet ⏳\n\nYour PC read the real lab. Do the open lines, then run \`node tools/lab-check.mjs ${Number(id)}\` again.\n\n${table}`);
}

// ------------------------------------------------------------ what happened
function eventKeys() {
  const keys = new Set();
  if (EVENT === 'push') { keys.add('push'); keys.add(`push:${(payload.ref || '').replace('refs/heads/', '')}`); }
  if (EVENT === 'pull_request') { keys.add('pull_request'); keys.add(`pull_request:${payload.action}`); if (payload.pull_request?.merged) keys.add('merged'); }
  if (EVENT === 'pull_request_review') keys.add('review');
  if (EVENT === 'issue_comment') keys.add('comment');
  if (EVENT === 'repository_dispatch') { keys.add('dispatch'); keys.add(`dispatch:${payload.action}`); }
  if (EVENT === 'workflow_run') {
    const name = payload.workflow_run?.name;
    keys.add(payload.action === 'completed' ? `run:${name}` : `run-start:${name}`);
  }
  return keys;
}

function makeCtx(state, chapter, issue) {
  const cache = new Map();
  const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
  const vars = varsFor(chapter, state, issue);
  const ctx = {
    repo: REPO, owner: OWNER, state, vars, folder: chapter.folder, branch: vars.branch,
    // the text of a file on GitHub (null when it is not there)
    file: (p, ref = 'main') => memo(`f:${ref}:${p}`, () => {
      const r = api(`${R}/contents/${p.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(ref)}`, { quiet: true });
      return r && r.content !== undefined && !Array.isArray(r) ? Buffer.from(r.content, 'base64').toString('utf8') : null;
    }),
    json: (p, ref = 'main') => { try { return JSON.parse(ctx.file(p, ref)); } catch { return null; } },
    dir: (p, ref = 'main') => memo(`d:${ref}:${p}`, () => {
      const r = api(`${R}/contents/${p}?ref=${encodeURIComponent(ref)}`, { quiet: true });
      return Array.isArray(r) ? r.map((e) => e.name) : [];
    }),
    branchExists: (b) => memo(`b:${b}`, () => !!api(`${R}/branches/${encodeURIComponent(b)}`, { quiet: true })),
    commits: (b) => memo(`c:${b}`, () => api(`${R}/commits?sha=${encodeURIComponent(b)}&per_page=10`, { quiet: true }) || []),
    // the newest commits that changed one file on main
    fileCommits: (p) => memo(`fc:${p}`, () => api(`${R}/commits?path=${encodeURIComponent(p)}&per_page=5`, { quiet: true }) || []),
    prs: (head) => memo(`p:${head}`, () => api(`${R}/pulls?state=all&head=${OWNER}:${head}&per_page=10`, { quiet: true }) || []),
    runs: (workflow) => memo(`r:${workflow}`, () => (api(`${R}/actions/workflows/${workflow}/runs?per_page=30`, { quiet: true }) || {}).workflow_runs || []),
    approvals: (runId) => memo(`a:${runId}`, () => api(`${R}/actions/runs/${runId}/approvals`, { quiet: true }) || []),
    environment: (name) => memo(`e:${name}`, () => api(`${R}/environments/${name}`, { quiet: true })),
    // reports from your PC (tools/monitor) since this exercise started
    facts: (type) => state.facts.filter((f) => f.type === type),
    // what you wrote in comments during this step
    said: () => state.said,
    saidLetter: () => {
      for (const s of [...state.said].reverse()) {
        const m = /^\s*(?:\/answer\s+)?\(?([a-d])\)?[.!]?\s*$/i.exec(s) || /^\s*\/answer\s+([a-d])\b/i.exec(s);
        if (m) return m[1].toUpperCase();
      }
      return null;
    },
    saidNumber: () => {
      for (const s of [...state.said].reverse()) {
        const m = /^\s*(?:\/answer\s+)?(?:line\s+)?#?(\d+)\s*\.?\s*$/i.exec(s);
        if (m) return Number(m[1]);
      }
      return null;
    },
    saidMatch: (re) => state.said.some((s) => re.test(s.replace(/\s+/g, ' '))),
  };
  return ctx;
}

async function evaluate(issue, state, chapter, keys, force) {
  let posted = false;
  for (let guard = 0; guard < 15; guard++) {
    const step = chapter.steps[state.step - 1];
    if (!step || state.done) return;
    // A pipeline run that started before this step was posted is not the
    // learner's answer to this step: check in silence, post nothing.
    const stale = EVENT === 'workflow_run' && state.stepAt && (payload.workflow_run?.run_started_at || payload.workflow_run?.created_at || '') < state.stepAt;
    const relevant = force || (!stale && (step.on || []).some((k) => keys.has(k)));
    let rows;
    try {
      rows = await step.check(makeCtx(state, chapter, issue));
    } catch (e) {
      log('check error', e);
      if (!relevant) return;
      rows = [{ ok: false, text: `I hit an error while I checked: ${String(e.message).slice(0, 200)}`, tip: 'Comment `/check` to try again.' }];
    }
    const failed = rows.some((r) => r.ok === false);
    const todo = rows.some((r) => r.todo);
    log(`step ${state.step}: ${rows.map((r) => (r.todo ? '?' : r.ok ? 'Y' : 'N')).join('')} relevant=${relevant}`);
    if (failed || todo) {
      // New good work shows on any event. GitHub can drop the run of the one
      // event that was the answer, and then a later event must show it.
      const good = rows.filter((r) => r.ok === true && !r.warn).length;
      const nudge = !relevant && step.nudge ? step.nudge(keys, makeCtx(state, chapter, issue), payload) : null;
      if (posted) state.seenGood = good;
      else if (relevant) {
        if (failed) state.attempts[state.step] = (state.attempts[state.step] || 0) + 1;
        showStatus(issue, state, resultTable(state, step, rows, failed ? 'fail' : 'todo'));
        state.seenGood = good;
      } else if (nudge) showStatus(issue, state, `${img('watch', 90)}\n\n${nudge}`);
      else if (!failed && good > (state.seenGood || 0)) {
        showStatus(issue, state, resultTable(state, step, rows, 'todo'));
        state.seenGood = good;
      }
      return;
    }
    showStatus(issue, state, resultTable(state, step, rows, 'pass'));
    if (state.step === chapter.steps.length) { await finishChapter(issue, state, chapter); return; }
    state.step += 1;
    postStep(issue, state, chapter);
    force = false;
    keys = new Set();
    posted = true; // the next look at the new step only counts what is there
  }
}

// --------------------------------------------------------------------- main
async function main() {
  if (payload.repository?.is_template) { log('this is the template: nothing to do'); return; }
  const keys = eventKeys();
  log('event', EVENT, [...keys].join(' '));
  for (const id of chapterIds()) CHAPTERS[id] = await loadChapter(id);

  // "Run workflow" button: start a chapter by number
  if (EVENT === 'workflow_dispatch') {
    const id = String(payload.inputs?.chapter || '0').padStart(2, '0');
    await startChapter(id, { again: true });
    return;
  }

  let issue = null;
  let state = null;
  let command = null;
  let arg = '';

  if (EVENT === 'issue_comment') {
    const trusted = ['OWNER', 'COLLABORATOR', 'MEMBER'].includes(payload.comment?.author_association);
    if (!trusted || payload.comment?.user?.type === 'Bot') { log('comment from someone else: ignored'); return; }
    const text = (payload.comment.body || '').trim();
    const m = /^\/([a-z]+)\b\s*([\s\S]*)$/i.exec(text);
    if (m) { command = m[1].toLowerCase(); arg = m[2].trim(); }
    const here = readState(payload.issue?.body);
    // commands that work on a closed exercise issue too
    if (here && ['again', 'restart', 'next', 'real'].includes(command)) {
      const target = { number: payload.issue.number, html_url: payload.issue.html_url, body: payload.issue.body };
      if (command === 'again' || command === 'restart') { await startChapter(here.chapter, { again: true }); return; }
      if (command === 'next') {
        const ids = chapterIds();
        const next = ids[ids.indexOf(here.chapter) + 1];
        if (!here.done) { comment(target, `${img('hint', 80)}\n\nFinish this chapter first. Then \`/next\` opens the next one.`); return; }
        if (!next) { comment(target, `${img('grad', 80)}\n\nThat was the last chapter that is ready. Comment \`/again\` to practise this one again.`); return; }
        await startChapter(next);
        return;
      }
      if (command === 'real') {
        const chapter = await loadChapter(here.chapter);
        if (!chapter.real) { comment(target, 'This chapter has no real-lab part.'); return; }
        if (chapter.real.match.test(arg.replace(/\s+/g, ' '))) {
          markReal(here.chapter);
          comment(target, `${img('grad', 110)}\n\n## The real one: done ✅\n\nThat is the proof I wanted. You ran chapter ${Number(here.chapter)} in the real lab. I marked it on your [progress board](https://github.com/${REPO}#your-progress).`);
        } else {
          comment(target, `${img('oops', 90)}\n\nThat is not the proof I look for. I need ${chapter.real.ask}\n\nLike this: \`/real ${chapter.real.example}\``);
        }
        return;
      }
    }
    if (text && !command) arg = text;
  }

  // The learner's PC read the real lab (tools/lab-check.mjs) and sends the result.
  // A report carries the few reports before it: a result whose own run was
  // dropped by GitHub is handled here too. labCheck answers each result once.
  if (EVENT === 'repository_dispatch') {
    const cp = payload.client_payload || {};
    const reports = cp.v === 2 ? [...(cp.recent || []), { type: payload.action, id: cp.id, at: cp.at, ...(cp.fact || {}) }] : [{ type: payload.action, ...cp }];
    for (const r of reports) if (r && r.type === 'lab-check') await labCheck(r);
    if (payload.action === 'lab-check') return;
  }

  issue = openExerciseIssue();
  if (!issue) {
    const progress = readProgress();
    if (!progress.started && EVENT === 'push' && payload.ref === 'refs/heads/main') {
      log('first push in a new copy: start the course');
      await startChapter(chapterIds()[0]);
    } else log('no open exercise: nothing to do');
    return;
  }
  state = readState(issue.body);
  const chapter = await loadChapter(state.chapter);
  let force = false;

  // A report from the PC. Each report also carries the few reports before it,
  // so a report is not lost when GitHub drops a queued run of this robot.
  if (EVENT === 'repository_dispatch') {
    const cp = payload.client_payload || {};
    const now = new Date().toISOString();
    const incoming = cp.v === 2
      ? [...(cp.recent || []).filter((r) => r && r.at >= state.startedAt), { type: payload.action, id: cp.id, at: cp.at || now, ...(cp.fact || {}) }]
      : [{ type: payload.action, at: now, ...cp }];
    const have = new Set(state.facts.map((x) => x.id).filter(Boolean));
    for (const fact of incoming) {
      if (fact.id && have.has(fact.id)) continue;
      state.facts.push(fact);
      if (fact.id) have.add(fact.id);
    }
    state.facts.sort((x, y) => String(x.at).localeCompare(String(y.at)));
    if (state.facts.length > 60) state.facts = state.facts.slice(-60);
  }
  if (EVENT === 'issue_comment') {
    if (command === 'check') force = true;
    else if (command === 'hint') {
      const step = chapter.steps[state.step - 1];
      comment(issue, `${img('hint', 100)}\n\n### Hint for step ${state.step}\n\n${fill(step.hint || 'Read the step one more time, slowly, and do each numbered line in order.', varsFor(chapter, state, issue))}`);
      saveState(issue, state);
      return;
    }
  }
  // The answers of this step are read from the issue itself, not from the
  // event: an answer counts also when its own event was dropped.
  state.said = answersSince(issue, state.stepAt || state.startedAt);

  await evaluate(issue, state, chapter, keys, force);
  // The robot commits to main only when a chapter starts or ends: a commit in
  // the middle of a chapter would block the learner's own `git push`.
  saveState(issue, state);
}

main().catch((e) => { console.error(e); process.exit(1); });
