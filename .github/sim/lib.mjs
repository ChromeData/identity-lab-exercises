// Small helpers for the practice pipelines. No packages: Node only.
import fs from 'node:fs';
import path from 'node:path';

export const say = (line = '') => console.log(line);
export function summary(markdown) {
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown + '\n');
}
// The commit message that save.mjs uses for this run.
export function note(text) {
  const file = path.join(process.env.RUNNER_TEMP || '.', 'sim-note.txt');
  fs.writeFileSync(file, text);
}
export function fail(message) {
  console.log(`::error::${message}`);
  summary(`### ❌ Stopped\n\n${message}`);
  process.exit(1);
}
export function readCsv(file) {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'));
  const head = lines.shift().split(',').map((h) => h.trim());
  return lines.map((l) => Object.fromEntries(l.split(',').map((v, i) => [head[i], (v || '').trim()])));
}
// One HR record = one small form file: lines of "name: value".
export function readForms(dir) {
  return fs.readdirSync(dir).filter((f) => f.endsWith('.yml')).sort().map((f) => {
    const rec = { file: f };
    for (const line of fs.readFileSync(path.join(dir, f), 'utf8').split(/\r?\n/)) {
      const m = /^([A-Za-z]+)\s*:\s*(.*?)\s*$/.exec(line);
      if (m && !line.startsWith('#')) rec[m[1]] = m[2].replace(/^["']|["']$/g, '').trim();
    }
    return rec;
  });
}
export function readJsonDir(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => ({ key: f.replace(/\.json$/, ''), ...JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) }));
}
export function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const { key, ...rest } = data;
  fs.writeFileSync(file, JSON.stringify(rest, null, 2) + '\n');
}
export function appendRun(dir, name, entry) {
  const file = path.join(dir, '.runs', `${name}.json`);
  let list = [];
  try { list = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* first run */ }
  list.push({ at: new Date().toISOString(), ...entry });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(list, null, 2) + '\n');
}
