// A thin wrapper for `terraform` in this exercise. It runs the real Terraform
// and changes nothing in what Terraform does. It reads what Terraform prints,
// and after a plan or an apply it tells Badge the result (the numbers only),
// so Badge can check your step. See report.mjs for what is sent.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { report, folderInRepo } from './report.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SHIM_DIR = path.resolve(HERE, '..', 'bin').toLowerCase();
const exe = process.platform === 'win32' ? 'terraform.exe' : 'terraform';
const real = (process.env.PATH || '').split(path.delimiter)
  .filter((d) => d && path.resolve(d).toLowerCase() !== SHIM_DIR)
  .map((d) => path.join(d, exe))
  .find((f) => fs.existsSync(f));
if (!real) {
  console.error('Terraform is not on this PC, or this terminal cannot find it (it is not on the PATH). Install it: https://developer.hashicorp.com/terraform/install  Then open a new terminal.');
  process.exit(127);
}
const args = process.argv.slice(2);
const sub = args.find((a) => !a.startsWith('-'));
const watch = sub === 'plan' || sub === 'apply';
const child = spawn(real, args, { stdio: ['inherit', watch ? 'pipe' : 'inherit', 'inherit'], windowsHide: true });
let seen = '';
if (watch) child.stdout.on('data', (chunk) => { process.stdout.write(chunk); seen = (seen + chunk.toString('utf8')).slice(-200000); });
child.on('close', (code) => {
  if (watch) {
    const text = seen.replace(/\x1b\[[0-9;]*m/g, '');
    const chdir = (args.find((a) => a.startsWith('-chdir=')) || '').slice(7);
    const folder = [folderInRepo(), chdir].filter(Boolean).join('/').replace(/\\/g, '/');
    const plan = /Plan: (\d+) to add, (\d+) to change, (\d+) to destroy/.exec(text);
    const done = /Apply complete! Resources: (\d+) added, (\d+) changed, (\d+) destroyed/.exec(text);
    if (sub === 'apply' && /Apply cancelled\./.test(text)) report('tf-apply', { folder, outcome: 'cancelled' });
    else if (sub === 'apply' && done) report('tf-apply', { folder, outcome: 'complete', added: +done[1], changed: +done[2], destroyed: +done[3] });
    else if (sub === 'plan' && plan) report('tf-plan', { folder, add: +plan[1], change: +plan[2], destroy: +plan[3] });
    else if (sub === 'plan' && /No changes\./.test(text)) report('tf-plan', { folder, add: 0, change: 0, destroy: 0, noChanges: true });
  }
  process.exit(code ?? 1);
});
