// hr-feed: read the HR file. For each worker that HR finished, make or change
// the account in Active Directory. A worker with a start date but no job is
// HELD: nothing is written until HR finishes the record.
import fs from 'node:fs';
import path from 'node:path';
import { say, summary, note, readForms, readJsonDir, writeJson } from './lib.mjs';

const [dir, flag] = process.argv.slice(2);
const dryRun = flag === '--dry-run' || process.env.DRY_RUN === 'true';
const rows = readForms(path.join(dir, 'hr'));
const adDir = path.join(dir, 'directory', 'ad', 'Workforce');
const accounts = new Map(readJsonDir(adDir).map((a) => [a.key, a]));
const names = new Set(rows.map((r) => `${r.givenName} ${r.surname}`));
const sent = [];
const held = [];

say(`Read ${rows.length} HR records.`);
for (const r of rows) {
  const who = `${r.givenName} ${r.surname}`;
  const key = `${r.givenName}.${r.surname}`.toLowerCase();
  const now = accounts.get(key);
  if (!r.startDate) continue; // a pre-hire: HR has not set a start date yet
  const why = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.startDate)) why.push(`the start date "${r.startDate}" is not a date like 2026-12-06`);
  if (!r.department || !r.jobTitle) why.push('HR gave a start date but no job yet. In HR: add the department and the job title');
  if (!r.manager) { if (!now) why.push('no manager yet. In HR: add the manager'); }
  else if (!names.has(r.manager)) why.push(`the manager "${r.manager}" is not a worker in HR`);
  else if (r.manager === who) why.push('a worker cannot be their own manager');
  if (why.length) { held.push({ who, id: r.employeeId, why: why.join('; ') }); continue; }

  const want = {
    displayName: who,
    samAccountName: key,
    userPrincipalName: `${key}@contosohealthlab.com`,
    employeeId: r.employeeId,
    department: r.department,
    title: r.jobTitle,
    manager: r.manager,
    employeeHireDate: r.startDate,
    ou: 'OU=Workforce,DC=corp,DC=contosohealthlab,DC=com',
    createdBy: 'hr-feed (HR inbound provisioning). No person made this account.',
    password: 'No person typed one. First sign-in: a one-time pass from the help desk.',
  };
  if (!now) {
    sent.push({ kind: 'Hired', verb: 'hire', who, detail: `${r.jobTitle} (${r.department})`, action: 'Create', result: 'account created in Active Directory' });
    if (!dryRun) writeJson(path.join(adDir, `${key}.json`), want);
  } else if (['department', 'title', 'manager'].some((k) => now[k] !== want[k])) {
    sent.push({ kind: 'Moved', verb: 'move', who, detail: `${r.jobTitle} (${r.department})`, action: 'Update', result: 'account changed in Active Directory' });
    if (!dryRun) writeJson(path.join(adDir, `${key}.json`), { ...want, employeeHireDate: now.employeeHireDate || r.startDate });
  }
}

for (const h of held) say(`HELD  ${h.who} (employee ${h.id}): ${h.why}.`);
if (!sent.length) say(`No change in HR (${rows.length} records read, ${held.length} held).`);
for (const s of sent) say(`${dryRun ? 'WOULD SEND' : 'SEND'}  ${s.verb} ${s.who}, ${s.detail}`);
if (!dryRun) for (const s of sent) say(`PROVISIONING LOG  ${s.who}  ${s.action}  Success`);

const lines = [`## HR feed${dryRun ? ' (dry run: nothing was sent)' : ''}`, ''];
for (const s of sent) lines.push(`- **${s.kind}:** ${s.who}, ${s.detail} - ${dryRun ? 'would be sent' : s.result}`);
for (const h of held) lines.push(`- **Held:** ${h.who} - ${h.why}. Nothing was written for this worker.`);
if (!sent.length && !held.length) lines.push('- No change in HR. Nothing to send.');
if (sent.length && !dryRun) {
  lines.push('', '### Provisioning log', '', '| Person | Action | Result |', '|---|---|---|');
  for (const s of sent) lines.push(`| ${s.who} | ${s.action} | Success |`);
  lines.push('', 'No screen had a password field. No person in IT did a thing.');
}
summary(lines.join('\n'));
note(sent.length ? sent.map((s) => `${s.kind}: ${s.who}`).join(', ') : held.length ? `Held: ${held.map((h) => h.who).join(', ')}` : 'no change');
