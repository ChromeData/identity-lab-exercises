// Save what a practice pipeline made: commit the given paths to main.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const [label, ...paths] = process.argv.slice(2);
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
const noteFile = path.join(process.env.RUNNER_TEMP || '.', 'sim-note.txt');
const noteText = fs.existsSync(noteFile) ? fs.readFileSync(noteFile, 'utf8').trim() : 'result';

git('config', 'user.name', 'github-actions[bot]');
git('config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com');
const real = paths.filter((p) => fs.existsSync(p));
if (real.length) git('add', '-A', '--', ...real);
if (!git('status', '--porcelain', '--untracked-files=no')) { console.log('Nothing new to save.'); process.exit(0); }
git('commit', '-q', '-m', `${label}: ${noteText}`);
for (let i = 0; i < 5; i++) {
  try { git('push', '-q', 'origin', 'HEAD:main'); console.log(`Saved: ${label}: ${noteText}`); process.exit(0); } catch {
    try { git('pull', '-q', '--rebase', 'origin', 'main'); } catch (e) { console.log('pull failed:', e.message.slice(0, 200)); }
  }
}
console.log('::error::Could not save the result to main.');
process.exit(1);
