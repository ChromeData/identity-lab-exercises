// provision-on-demand: send ONE person from Entra to AWS IAM Identity Center
// now, and show the four stages that Entra shows: import, scope, match, action.
import fs from 'node:fs';
import path from 'node:path';
import { say, summary, note, readJsonDir, writeJson, appendRun } from './lib.mjs';

const [dir, raw] = process.argv.slice(2);
const key = String(raw || '').trim().toLowerCase().replace(/@.*$/, '').replace(/\s+/g, '.');
const users = readJsonDir(path.join(dir, 'directory', 'entra', 'users'));
const assignments = readJsonDir(path.join(dir, 'world', 'entra', 'assignments'));
const awsDir = path.join(dir, 'world', 'aws', 'identity-center', 'users');
const stages = [];
const stage = (name, result, detail) => { stages.push({ name, result, detail }); say(`${name.toUpperCase().padEnd(7)} ${result}: ${detail}`); };
let outcome = 'failed';

const user = users.find((u) => u.key === key);
if (!user) stage('Import', 'Failure', `Entra has no user "${key}". Use a name like sam.rivera.`);
else {
  stage('Import', 'Success', `Read ${user.displayName} from Entra.`);
  const a = assignments.find((x) => x.key === key);
  const inScope = a && (a.gives || []).includes('AWS');
  if (!inScope) {
    stage('Scope', 'Skipped', a ? `${user.displayName} has "${a.package}", and that package does not give AWS. Nothing is sent.` : `${user.displayName} has no access package that gives AWS. Nothing is sent.`);
    outcome = 'skipped';
  } else {
    stage('Scope', 'Success', `${user.displayName} has "${a.package}", which gives AWS.`);
    const exists = fs.existsSync(path.join(awsDir, `${key}.json`));
    stage('Match', 'Success', exists ? 'AWS already has this user. It will be updated.' : 'AWS has no user with this name. It will be created.');
    writeJson(path.join(awsDir, `${key}.json`), { userName: user.userPrincipalName, displayName: user.displayName, madeBy: 'SCIM from Entra. No person made this user in AWS.', permissionSet: 'ViewOnlyAccess' });
    stage('Action', 'Success', exists ? 'Update' : 'Create');
    outcome = exists ? 'updated' : 'created';
  }
}
const icon = { Success: '✅', Skipped: '⏭️', Failure: '❌' };
summary([`## Provision on demand: ${key}`, '', '| Stage | Result | What happened |', '|---|---|---|', ...stages.map((s) => `| ${s.name} | ${icon[s.result]} ${s.result} | ${s.detail} |`)].join('\n'));
appendRun(dir, 'provision', { user: key, outcome });
note(`${key}: ${outcome}`);
if (outcome === 'failed') process.exit(1);
