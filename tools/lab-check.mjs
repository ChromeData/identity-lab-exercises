// Let Badge check the REAL lab:   node tools/lab-check.mjs 2
//
// After you run a chapter in the real lab, this reads the result from the real
// Microsoft Entra tenant and tells Badge "pass" or "not yet".
//
// - It only READS. It changes nothing in the lab.
// - It uses the lab's own read sign-in on this PC (the lab's op-rest.mjs). This
//   file holds no key and asks for none.
// - It sends to your exercise repository the result lines that you see on the
//   screen, and nothing else: no tenant name, no sign-in name, no token.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { report } from './monitor/report.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const number = args.find((a) => /^\d{1,2}$/.test(a));
const say = (s = '') => console.log(s);

if (!number) {
  say('\nWhich chapter? Type the number, like this:   node tools/lab-check.mjs 2\n');
  process.exit(2);
}
const id = number.padStart(2, '0');
const chapterFile = path.join(ROOT, '.github', 'exercises', id, 'chapter.mjs');
const chapter = fs.existsSync(chapterFile) ? (await import(pathToFileURL(chapterFile).href)).default : null;
if (!chapter?.real?.live) {
  say(`\nChapter ${Number(id)} has no check in the real lab.\n`);
  process.exit(2);
}

// ------------------------------------------------- find the real lab's folder
const places = [flag('--lab'), process.env.CONTOSO_LAB, path.resolve(ROOT, '..', 'contoso-health-identity-lab'), path.join(os.homedir(), 'labs', 'contoso-health-identity-lab'), path.join(os.homedir(), 'contoso-health-identity-lab')].filter(Boolean);
const opRest = places.map((p) => path.join(p, 'lab', 'scripts', 'operator', 'op-rest.mjs')).find((f) => fs.existsSync(f));
if (!opRest) {
  say('\nI cannot find the folder of the real lab on this PC.');
  say('Tell me where it is, like this:');
  say(`  node tools/lab-check.mjs ${Number(id)} --lab C:\\path\\to\\contoso-health-identity-lab\n`);
  process.exit(2);
}

// --------------------------------------------- read the real lab (GET only)
function graph(query) {
  const out = execFileSync(process.execPath, [opRest, '--method', 'GET', '--url', `https://graph.microsoft.com/v1.0/${query}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, timeout: 90000, maxBuffer: 32 * 1024 * 1024 });
  return JSON.parse(out);
}
const q = (s) => encodeURIComponent(s.replace(/'/g, "''"));
const name = flag('--worker') || 'Sam Rivera';
let workerCache;
const lab = {
  name,
  // The worker's user in Entra, or null.
  worker() {
    if (workerCache === undefined) {
      const r = graph(`users?$filter=displayName eq '${q(name)}'&$select=id,displayName,jobTitle,department,onPremisesSyncEnabled,accountEnabled`);
      workerCache = r.value?.[0] || null;
    }
    return workerCache;
  },
  // The rows of the Entra provisioning log about the worker.
  provisioning(user) {
    const filters = [`sourceIdentity/displayName eq '${q(name)}'`, `targetIdentity/displayName eq '${q(name)}'`];
    if (user?.id) filters.push(`targetIdentity/id eq '${user.id}'`, `sourceIdentity/id eq '${user.id}'`);
    const rows = new Map();
    for (const f of filters) {
      try {
        for (const r of graph(`auditLogs/provisioning?$top=50&$filter=${encodeURIComponent(f)}`).value || []) {
          rows.set(r.id, { action: String(r.provisioningAction || '').toLowerCase(), status: String(r.provisioningStatusInfo?.status || '').toLowerCase(), from: r.sourceSystem?.displayName || '', to: r.targetSystem?.displayName || '' });
        }
      } catch { /* one filter that the log does not take is not an error */ }
    }
    // A row from HR to Active Directory has no name on it. The name is in the
    // list of the properties that the row wrote.
    try {
      const f = "targetSystem/displayName eq 'On Premises Active Directory' and provisioningAction eq 'create'";
      for (const r of graph(`auditLogs/provisioning?$top=100&$filter=${encodeURIComponent(f)}`).value || []) {
        const wrote = (r.modifiedProperties || []).some((p) => ['displayname', 'cn'].includes(String(p.displayName).toLowerCase()) && String(p.newValue).trim().toLowerCase() === name.toLowerCase());
        if (wrote) rows.set(r.id, { action: 'create', status: String(r.provisioningStatusInfo?.status || '').toLowerCase(), from: r.sourceSystem?.displayName || '', to: r.targetSystem?.displayName || '' });
      }
    } catch { /* the same */ }
    if (process.env.BADGE_DEBUG) console.log(`  (log rows about ${name}: ${[...rows.values()].map((r) => `${r.from} > ${r.to}: ${r.action}, ${r.status}`).join(' | ') || 'none'})`);
    return [...rows.values()];
  },
  // The access packages that the worker has, with their state.
  packages(user) {
    const r = graph(`identityGovernance/entitlementManagement/assignments?$filter=target/objectId eq '${user.id}'&$expand=accessPackage($select=displayName)&$select=state&$top=50`);
    // one line for each package: the active one if there is one
    const byName = new Map();
    for (const a of r.value || []) {
      const p = { name: a.accessPackage?.displayName || '', state: String(a.state || '').toLowerCase() };
      if (!byName.has(p.name) || p.state === 'delivered') byName.set(p.name, p);
    }
    return [...byName.values()];
  },
};

say(`\nBadge reads the real lab for chapter ${Number(id)}: ${chapter.title}`);
say('(read only: nothing in the lab changes)\n');
let rows;
try {
  rows = await chapter.real.live(lab);
} catch (e) {
  const why = String(e.stderr || e.message || e).trim().split('\n').filter(Boolean).pop() || 'no answer';
  say(`  !!   I could not read the real lab from this PC: ${why.slice(0, 200)}`);
  say('\nThe lab must be on, and this PC must have the lab\'s operator sign-in (the lab\'s own set-up chapter).');
  say(`You can also give the proof by hand. On the chapter's page on GitHub, comment:  /real ${chapter.real.example}\n`);
  process.exit(1);
}
for (const r of rows) {
  say(`  ${r.ok ? 'OK  ' : 'NOT YET'}  ${r.text}`);
  if (!r.ok && r.fix) say(`           ${r.fix}`);
}
const all = rows.length > 0 && rows.every((r) => r.ok);
say('');
const sent = report('lab-check', { chapter: id, ok: all, checks: rows.map((r) => ({ ok: !!r.ok, text: String(r.text).slice(0, 200), fix: r.ok || !r.fix ? undefined : String(r.fix).slice(0, 300) })) }, { quiet: true });
if (all) say(sent ? 'All of it is right. I told Badge: look at your progress board on GitHub in a moment.' : `All of it is right, but I could not tell Badge. On the chapter's page on GitHub, comment:  /real ${chapter.real.example}`);
else say('Not all of it is there yet. Do the lines marked NOT YET in the real lab, then run this again.');
say('');
process.exit(all ? 0 : 1);
