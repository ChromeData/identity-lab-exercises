// Tell Badge (the robot on GitHub) what happened on this PC.
// It sends one small event to YOUR copy of the exercise repository, with the
// `gh` sign-in that is already on this PC. It sends no file content, no path
// outside the repository, no name and no key. It never stops your work: when
// it cannot send, it says so in one line and goes on.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

function run(cmd, args, input) {
  return execFileSync(cmd, args, { encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true }).trim();
}
export function repoSlug() {
  const url = run('git', ['remote', 'get-url', 'origin']);
  const m = /github\.com[:/]([^/]+)\/([^/]+?)(?:\.git)?$/.exec(url);
  if (!m) throw new Error('this folder is not a clone of a GitHub repository');
  return `${m[1]}/${m[2]}`;
}
export function folderInRepo() {
  try { return run('git', ['rev-parse', '--show-prefix']).replace(/\/$/, ''); } catch { return ''; }
}
// A small note of the last reports, kept in the .git folder of your copy (it is
// never committed). Each report carries the few before it, so Badge misses
// nothing when two reports arrive close together.
function remember(type, payload) {
  const fact = { type, id: randomUUID().slice(0, 8), at: new Date().toISOString(), ...payload };
  let recent = [];
  try {
    const file = path.join(run('git', ['rev-parse', '--absolute-git-dir']), 'badge-reports.json');
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    try { recent = JSON.parse(fs.readFileSync(file, 'utf8')).filter((r) => r.at >= hourAgo).slice(-6); } catch { /* no note yet */ }
    fs.writeFileSync(file, JSON.stringify([...recent, fact]));
  } catch { /* the note is a help, not a need */ }
  return { fact, recent: recent.map((r) => ({ ...r, files: r.files ? r.files.slice(0, 10) : undefined })) };
}
export function report(type, payload = {}, { quiet = false } = {}) {
  try {
    const slug = repoSlug();
    const { fact, recent } = remember(type, payload);
    run('gh', ['api', '-X', 'POST', `repos/${slug}/dispatches`, '--input', '-'], JSON.stringify({ event_type: type, client_payload: { v: 2, id: fact.id, at: fact.at, fact: payload, recent } }));
    if (!quiet) console.log(`\x1b[2m[Badge saw: ${describe(type, payload)}]\x1b[0m`);
    return true;
  } catch (e) {
    if (!quiet) console.log(`\x1b[2m[Badge could not see this (${String(e.stderr || e.message).trim().split('\n')[0].slice(0, 120)}). Your work is fine. Go on.]\x1b[0m`);
    return false;
  }
}
function describe(type, p) {
  if (type === 'pc-hello') return 'your PC says hello';
  if (type === 'git-checkout') return `you are on branch ${p.branch}`;
  if (type === 'git-commit') return `commit "${p.subject}" on ${p.branch}`;
  if (type === 'tf-plan') return p.noChanges ? 'terraform plan: no changes' : `terraform plan: ${p.add} to add, ${p.change} to change, ${p.destroy} to destroy`;
  if (type === 'tf-apply') return p.outcome === 'cancelled' ? 'terraform apply: you said no, so it was cancelled' : `terraform apply: ${p.added} added, ${p.changed} changed, ${p.destroyed} destroyed`;
  return type;
}

// used by the git hooks:  node tools/monitor/report.mjs git-commit
if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('tools/monitor/report.mjs')) {
  const type = process.argv[2];
  try {
    const branch = run('git', ['branch', '--show-current']);
    if (type === 'git-checkout') {
      // argv: <old head> <new head> <1 = a branch was checked out>
      if (process.argv[5] === '1' && branch) report(type, { branch });
    } else if (type === 'git-commit') {
      const subject = run('git', ['log', '-1', '--pretty=%s']);
      const files = run('git', ['show', '--pretty=format:', '--name-only', 'HEAD']).split('\n').filter(Boolean).slice(0, 30);
      report(type, { branch, subject: subject.slice(0, 200), files });
    }
  } catch { /* never block git */ }
}
