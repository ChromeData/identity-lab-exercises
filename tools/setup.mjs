// Run this one time after you clone the exercise:   node tools/setup.mjs
// It checks the tools on this PC and lets Badge (the robot on GitHub) see the
// work that you do here: the branch you are on, your commits, and the result
// of terraform plan and terraform apply.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { report, repoSlug } from './monitor/report.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = (cmd, args) => { try { return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], cwd: ROOT, shell: process.platform === 'win32' && cmd === 'terraform' }).trim(); } catch { return null; } };
const ok = (yes, good, bad) => { console.log(`${yes ? '  OK  ' : '  !!  '} ${yes ? good : bad}`); return yes; };

console.log('\nBadge setup\n');
const git = out('git', ['--version']);
ok(!!git, git, 'git is not on this PC.');
const gh = out('gh', ['auth', 'status']) !== null;
ok(gh, 'gh is signed in to GitHub.', 'gh is not signed in. Type:  gh auth login   then run this setup again.');
const tfv = (out('terraform', ['version']) || '').split('\n')[0];
ok(!!tfv, tfv, 'terraform did not answer. Close this terminal, open a new one (Terminal > New Terminal) and run the setup again.');

let slug = null;
try { slug = repoSlug(); } catch { /* below */ }
ok(!!slug, `This folder is your copy: ${slug}`, 'This folder is not a clone of your copy on GitHub.');

if (git && slug) {
  execFileSync('git', ['config', 'core.hooksPath', 'tools/hooks'], { cwd: ROOT });
  ok(true, 'Badge can see your branches and commits (git hooks are on).');
}
// Is the terraform wrapper the first terraform in this terminal?
const first = process.platform === 'win32' ? (out('where', ['terraform']) || '').split(/\r?\n/)[0] : out('which', ['terraform']) || '';
const wrapped = first.replace(/\\/g, '/').toLowerCase().includes('/tools/bin/');
ok(wrapped, 'Badge can see terraform plan and apply (the wrapper is on).', 'Badge cannot see terraform yet. In VS Code: answer "Yes, I trust the authors" for this folder, then Terminal > New Terminal, and run the setup again. You can go on without it: the step tells you what to paste.');

const sent = gh && slug && report('pc-hello', { git: !!git, gh, terraform: tfv.replace(/^Terraform v/, ''), wrapped, node: process.version, os: process.platform }, { quiet: true });
console.log('');
if (sent) console.log('Done. Badge got your hello. Go back to the exercise page in your browser and wait a moment.\n');
else console.log('Badge did not get the hello. Fix the lines marked !! above and run the setup again.\n');
