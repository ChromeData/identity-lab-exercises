// cloud-sync: copy the accounts of the OUs in scope from Active Directory to
// Entra. An OU that is not in scope stays in Active Directory only.
import fs from 'node:fs';
import path from 'node:path';
import { say, summary, note, fail, readJsonDir, writeJson } from './lib.mjs';

const [dir, flag] = process.argv.slice(2);
const SCOPE = ['Workforce', 'Disabled'];
if (flag === '--need-dc' && !fs.existsSync(path.join(dir, 'world', 'azure', 'vm-dc01.json'))) {
  fail('No agent answers. The server vm-dc01 does not exist yet, so nothing can read Active Directory. Build it first (the Terraform change), then run the sync again.');
}
const adRoot = path.join(dir, 'directory', 'ad');
const entraDir = path.join(dir, 'directory', 'entra', 'users');
const before = new Map(readJsonDir(entraDir).map((u) => [u.key, u]));
const rows = [];
let changed = 0;
say('Agent on vm-dc01: Active. Start one sync cycle.');
for (const ou of fs.readdirSync(adRoot).sort()) {
  const accounts = readJsonDir(path.join(adRoot, ou));
  if (!SCOPE.includes(ou)) {
    say(`SKIP  OU ${ou}: not in the sync scope. ${accounts.length} account(s) stay in Active Directory only.`);
    rows.push(`| OU ${ou} | ${accounts.length} account(s) | ⏭️ Skipped: this OU is not in the sync scope |`);
    continue;
  }
  for (const a of accounts) {
    const user = {
      displayName: a.displayName,
      userPrincipalName: a.userPrincipalName,
      department: a.department,
      jobTitle: a.title,
      employeeId: a.employeeId,
      employeeHireDate: a.employeeHireDate,
      accountEnabled: ou !== 'Disabled',
      onPremisesSyncEnabled: true,
      source: 'Windows Server AD',
    };
    const old = before.get(a.key);
    const { key, ...oldRest } = old || {};
    const same = old && JSON.stringify(oldRest) === JSON.stringify(user);
    if (same) { say(`SYNC  ${a.displayName}: no change`); continue; }
    writeJson(path.join(entraDir, `${a.key}.json`), user);
    changed += 1;
    say(`SYNC  ${a.displayName}: ${old ? 'changed' : 'created'} in Entra (source: Windows Server AD)`);
    rows.push(`| ${a.displayName} | OU ${ou} | ✅ ${old ? 'Changed' : 'Created'} in Entra. On-premises sync enabled: Yes |`);
  }
}
say(`Sync cycle done: ${changed} change(s).`);
summary(['## Cloud Sync: one cycle', '', '| What | From | Result |', '|---|---|---|', ...rows, '', changed ? '' : 'Nothing was different. Entra already matched Active Directory.'].join('\n'));
if (flag === '--need-dc') note(`${changed} account(s) copied from Active Directory to Entra`);
