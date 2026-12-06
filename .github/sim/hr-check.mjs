// hr-check: the tests of the HR records. It changes nothing. It reads each
// record and says "ok" or "FAIL". One FAIL makes the run red.
//
//   node .github/sim/hr-check.mjs 01-hr-hires-an-employee/hr
import { say, summary, readForms } from './lib.mjs';

const dir = process.argv[2];
if (!dir) { console.log('::error::Give the HR folder, like this: node .github/sim/hr-check.mjs 01-hr-hires-an-employee/hr'); process.exit(1); }
const rows = readForms(dir);
const names = new Set(rows.map((r) => `${r.givenName} ${r.surname}`));
const bad = [];

say(`Check ${rows.length} HR records.`);
for (const r of rows) {
  const why = [];
  if (!/^\d{6}$/.test(r.employeeId || '')) why.push(`employeeId "${r.employeeId || ''}" is not 6 digits`);
  if (!r.givenName || !r.surname) why.push('the name is not complete');
  if (r.startDate && !/^\d{4}-\d{2}-\d{2}$/.test(r.startDate)) why.push(`startDate "${r.startDate}" is not a date like 2026-12-06`);
  if (r.manager && !names.has(r.manager)) why.push(`manager "${r.manager}" is not a worker in HR`);
  if (why.length) { bad.push({ file: r.file, why }); for (const w of why) say(`FAIL  ${r.file}: ${w}`); }
  else say(`ok    ${r.file}`);
}
say('');
say(`${rows.length} records: ${rows.length - bad.length} ok, ${bad.length} failed.`);

const lines = ['## HR check', ''];
if (!bad.length) lines.push(`All ${rows.length} HR records are right. ✅`);
for (const b of bad) for (const w of b.why) lines.push(`- ❌ **${b.file}**: ${w}`);
summary(lines.join('\n'));
if (bad.length) {
  console.log(`::error::${bad.length} HR record${bad.length > 1 ? 's are' : ' is'} not right. Read the lines that start with FAIL.`);
  process.exit(1);
}
