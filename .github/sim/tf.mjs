// The Terraform part of the practice pipelines.
//   node tf.mjs plan        on a pull request: check, plan, and write the plan
//                           as a comment on the pull request (plain words on top)
//   node tf.mjs plan-main   after a merge: plan the folders that changed
//   node tf.mjs apply       after a person approved: make the change
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { say, summary, note } from './lib.mjs';

const mode = process.argv[2];
const REPO = process.env.GITHUB_REPOSITORY;
const FOLDER_RE = /^(0\d-[^/]+)\/infra\/(?:[^/]+\.tf|lab\.tfvars)$/;

function tf(folder, args, { allowFail = false } = {}) {
  const r = spawnSync('terraform', args, { cwd: path.join(folder, 'infra'), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const out = `${r.stdout || ''}${r.stderr || ''}`;
  process.stdout.write(out);
  if (r.status !== 0 && !allowFail) throw Object.assign(new Error(`terraform ${args[0]} failed`), { out });
  return { status: r.status, out };
}
function describe(change) {
  const side = change.change.after || change.change.before || {};
  let thing = {};
  try { thing = JSON.parse(side.content); } catch { /* not one of ours */ }
  return { name: thing.name || change.address, what: thing.what || '' };
}
function planFolder(folder) {
  tf(folder, ['init', '-input=false', '-no-color']);
  const fmt = tf(folder, ['fmt', '-check', '-diff', '-no-color'], { allowFail: true });
  if (fmt.status !== 0) throw Object.assign(new Error('terraform fmt found a layout problem'), { out: fmt.out, friendly: 'The file layout is not the standard one. On your PC, in the `infra` folder, run `terraform fmt`. Then commit and push again.' });
  tf(folder, ['validate', '-no-color']);
  const plan = tf(folder, ['plan', '-var-file=lab.tfvars', '-input=false', '-no-color', '-lock=false', '-out=tfplan']);
  const json = JSON.parse(execFileSync('terraform', ['show', '-json', 'tfplan'], { cwd: path.join(folder, 'infra'), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
  const items = [];
  for (const rc of json.resource_changes || []) {
    const a = rc.change.actions.join(',');
    const kind = a === 'create' ? 'add' : a === 'update' ? 'change' : a === 'delete' ? 'destroy' : a.includes('delete') && a.includes('create') ? 'replace' : null;
    if (kind) items.push({ kind, ...describe(rc) });
  }
  const count = (k) => items.filter((i) => i.kind === k).length;
  const totals = { add: count('add') + count('replace'), change: count('change'), destroy: count('destroy') + count('replace') };
  const text = (/(Plan: .*|No changes\..*)/.exec(plan.out) || [''])[0];
  return { folder, items, totals, text, raw: plan.out };
}
function plainWords(p) {
  const icon = { add: '➕ add', change: '✏️ change', destroy: '🗑️ destroy', replace: '♻️ replace' };
  const lines = [`### \`${p.folder}\``, ''];
  if (!p.items.length) lines.push('**No changes.** What is built already matches the files.');
  else {
    lines.push(`**Plan: ${p.totals.add} to add, ${p.totals.change} to change, ${p.totals.destroy} to destroy.**`, '', '| | Thing | What it is |', '|---|---|---|');
    for (const i of p.items) lines.push(`| ${icon[i.kind]} | \`${i.name}\` | ${i.what} |`);
  }
  return lines.join('\n');
}
function fence(text) { return '```text\n' + text.replace(/```/g, "'''").trim().slice(-6000) + '\n```'; }

function gh(args, input) { return execFileSync('gh', args, { encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe'] }); }

if (mode === 'plan') {
  const pr = process.env.PR_NUMBER;
  const files = JSON.parse(gh(['api', `repos/${REPO}/pulls/${pr}/files?per_page=100`])).map((f) => f.filename);
  const folders = [...new Set(files.map((f) => (FOLDER_RE.exec(f) || [])[1]).filter(Boolean))];
  const MARK = '<!-- practice-terraform-plan -->';
  let body = `${MARK}\n## What this change would do\n\n`;
  let failed = false;
  if (!folders.length) body += 'This pull request does not change a Terraform file or `lab.tfvars`, so there is nothing to plan.';
  for (const folder of folders) {
    try {
      const p = planFolder(folder);
      body += `${plainWords(p)}\n\n<details><summary>Terraform's own words</summary>\n\n${fence(p.raw)}\n\n</details>\n\n`;
    } catch (e) {
      failed = true;
      body += `### \`${folder}\`\n\n❌ **The plan stopped: ${e.message}.**\n\n${e.friendly || 'Read the red lines below. Fix the file, commit and push again.'}\n\n${fence(e.out || '')}\n\n`;
    }
  }
  body += '\n---\nNothing is changed yet. This is only the plan: the identity that made it can read and cannot write. Terraform makes the change after the merge, when a person approves the apply.';
  summary(body);
  const comments = JSON.parse(gh(['api', `repos/${REPO}/issues/${pr}/comments?per_page=100`]));
  const mine = comments.find((c) => c.body && c.body.startsWith(MARK));
  if (mine) gh(['api', '-X', 'PATCH', `repos/${REPO}/issues/comments/${mine.id}`, '--input', '-'], JSON.stringify({ body }));
  else gh(['api', '-X', 'POST', `repos/${REPO}/issues/${pr}/comments`, '--input', '-'], JSON.stringify({ body }));
  process.exit(failed ? 1 : 0);
}

if (mode === 'plan-main') {
  const changed = execFileSync('git', ['diff', '--name-only', process.env.BEFORE, process.env.AFTER], { encoding: 'utf8' }).split('\n');
  const folders = [...new Set(changed.map((f) => (FOLDER_RE.exec(f) || [])[1]).filter(Boolean))];
  const todo = [];
  let text = '## The plan that waits for your approval\n\n';
  for (const folder of folders) {
    const p = planFolder(folder);
    text += plainWords(p) + '\n\n';
    if (p.items.length) todo.push(folder);
  }
  text += todo.length
    ? 'The **apply** job now waits. Open **Review deployments**. Reject = nothing changes. Approve and deploy = Terraform makes exactly this change.'
    : 'Nothing to change, so there is no apply.';
  summary(text);
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `folders=${todo.join(' ')}\n`);
  process.exit(0);
}

if (mode === 'apply') {
  const notes = [];
  let text = '## What changed\n\n';
  for (const folder of (process.env.FOLDERS || '').split(' ').filter(Boolean)) {
    tf(folder, ['init', '-input=false', '-no-color']);
    const r = tf(folder, ['apply', '-var-file=lab.tfvars', '-input=false', '-no-color', '-auto-approve']);
    const done = (/Apply complete! Resources: (\d+) added, (\d+) changed, (\d+) destroyed\./.exec(r.out) || [])[0] || 'apply finished';
    notes.push(done.replace('Apply complete! Resources: ', ''));
    text += `### \`${folder}\`\n\n**${done}**\n\nThe things are in the folder \`${folder}/world\`. Look at them: the log says it worked, but the proof is to see the thing itself.\n\n`;
    fs.rmSync(path.join(folder, 'infra', 'tfplan'), { force: true });
  }
  summary(text);
  note(notes.join('; ') || 'no change');
  say(text);
  process.exit(0);
}
console.log('usage: node tf.mjs plan | plan-main | apply');
process.exit(2);
