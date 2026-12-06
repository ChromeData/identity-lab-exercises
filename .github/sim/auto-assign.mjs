// auto-assign: day-one ("birthright") access. For each worker in Entra, find
// the rule for the department and job title, and give that access package.
// dry-run shows what would happen. execute does it.
import fs from 'node:fs';
import path from 'node:path';
import { say, summary, note, fail, readJsonDir, writeJson, appendRun } from './lib.mjs';

const [dir, mode] = process.argv.slice(2);
const packages = readJsonDir(path.join(dir, 'world', 'entra', 'access-packages'));
if (!packages.length) fail('There are no access packages yet. Turn on governance with a Terraform change first (the pull request), then run this again.');
const rules = JSON.parse(fs.readFileSync(path.join(dir, 'access', 'birthright-rules.json'), 'utf8')).rules;
const users = readJsonDir(path.join(dir, 'directory', 'entra', 'users'));
const assignDir = path.join(dir, 'world', 'entra', 'assignments');
const have = new Set(readJsonDir(assignDir).map((a) => a.key));
const rows = [];
let given = 0;
let noRule = 0;
say(`Mode: ${mode}. ${users.length} workers, ${rules.length} rules, ${packages.length} access packages.`);
for (const u of users) {
  const rule = rules.find((r) => r.department === u.department && r.jobTitle === u.jobTitle);
  if (!rule) {
    noRule += 1;
    say(`NO RULE  ${u.displayName}: job title "${u.jobTitle}" (${u.department}) matches no rule. Nothing given.`);
    rows.push(`| ${u.displayName} | ${u.jobTitle} (${u.department}) | ⚠️ No rule matches. Nothing given. |`);
    continue;
  }
  const pkg = packages.find((p) => p.name === rule.package);
  if (!pkg) { say(`NO PACKAGE  ${u.displayName}: the rule names "${rule.package}", and that package does not exist.`); rows.push(`| ${u.displayName} | ${u.jobTitle} | ❌ The package "${rule.package}" does not exist |`); continue; }
  if (have.has(u.key)) { say(`OK  ${u.displayName} already has ${pkg.name}`); rows.push(`| ${u.displayName} | ${u.jobTitle} (${u.department}) | Already has **${pkg.name}** |`); continue; }
  given += 1;
  if (mode === 'execute') {
    writeJson(path.join(assignDir, `${u.key}.json`), { person: u.displayName, package: pkg.name, gives: pkg.gives, how: 'Automatic: the rule for the job title. Nobody asked for it and nobody approved it.', rule: `${rule.jobTitle} (${rule.department})` });
    say(`ASSIGN  ${u.displayName} -> ${pkg.name}  (rule: ${rule.jobTitle}, ${rule.department})`);
    rows.push(`| ${u.displayName} | ${u.jobTitle} (${u.department}) | ✅ Got **${pkg.name}** |`);
  } else {
    say(`WOULD ASSIGN  ${u.displayName} -> ${pkg.name}  (rule: ${rule.jobTitle}, ${rule.department})`);
    rows.push(`| ${u.displayName} | ${u.jobTitle} (${u.department}) | Would get **${pkg.name}** |`);
  }
}
summary([`## Day-one access (${mode})`, '', mode === 'execute' ? '' : '**Dry run: nothing was changed.** This is what would happen.', '', '| Person | Job in HR | Result |', '|---|---|---|', ...rows].join('\n'));
appendRun(dir, 'auto-assign', { mode, given, noRule });
note(mode === 'execute' ? `${given} package(s) given` : `dry run, ${given} would be given`);
