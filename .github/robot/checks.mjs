// Small helpers that the chapters' checks share.
export const row = (ok, text, tip) => ({ ok: !!ok, text, tip });
export const todo = (text, tip) => ({ todo: true, text, tip });
export const warn = (text, tip) => ({ ok: true, warn: true, text, tip });

// lab.tfvars -> { enable_dc: 'true', alert_email: 'x@y' }
export function tfvars(text) {
  const out = {};
  for (const line of (text || '').split(/\r?\n/)) {
    const m = /^\s*([a-z0-9_]+)\s*=\s*(.*?)\s*(?:#.*)?$/i.exec(line);
    if (m) out[m[1]] = m[2].replace(/^"|"$/g, '');
  }
  return out;
}
// an HR form file -> { startDate: '2026-12-06', ... }
export function form(text) {
  const out = {};
  for (const line of (text || '').split(/\r?\n/)) {
    const m = /^([A-Za-z]+)\s*:\s*(.*?)\s*$/.exec(line);
    if (m && !line.startsWith('#')) out[m[1]] = m[2].replace(/^["']|["']$/g, '').trim();
  }
  return out;
}
// runs of a pipeline since this exercise started, newest first
export function runsSince(ctx, workflow) {
  return ctx.runs(workflow).filter((r) => !ctx.state.startedAt || r.created_at >= ctx.state.startedAt);
}
export const link = (run, words) => (run ? `[${words}](${run.html_url})` : words);

// The pull request part that chapters 2 and 3 share.
export function branchRows(ctx, file, wants) {
  const b = ctx.branch;
  const onGitHub = ctx.branchExists(b);
  const rows = [row(onGitHub, `Branch \`${b}\` is on GitHub`, `In the terminal: \`git push -u origin ${b}\``)];
  if (!onGitHub) return { rows, pr: null };
  const vars = tfvars(ctx.file(file, b));
  for (const [k, v] of Object.entries(wants)) {
    rows.push(row(vars[k] === v, `On the branch, \`${k}\` is \`${vars[k] ?? 'missing'}\``, `It must be \`${k} = ${v}\`. Change it in \`${file.split('/').pop()}\`, save, commit and push again.`));
  }
  const pr = ctx.prs(b).find((p) => p.state === 'open' || p.merged_at) || null;
  rows.push(row(!!pr, pr ? `Pull request #${pr.number} asks to add \`${b}\` to \`main\`` : 'A pull request from your branch to `main`', `Open your repository on GitHub. Click the yellow **Compare & pull request** button, then **Create pull request**.`));
  return { rows, pr };
}
// The gate part: what happened at "Review deployments".
export function gate(ctx) {
  const runs = runsSince(ctx, 'terraform-apply.yml');
  const run = runs[0] || null;
  const reviews = runs.flatMap((r) => ctx.approvals(r.id).map((a) => ({ ...a, run: r })));
  return {
    run,
    waiting: !!run && run.status === 'waiting',
    rejected: reviews.some((a) => a.state === 'rejected'),
    approved: reviews.some((a) => a.state === 'approved'),
    success: runs.some((r) => r.status === 'completed' && r.conclusion === 'success'),
  };
}
export function gateNudge(keys, ctx) {
  if (!keys.has('run-start:terraform-apply')) return null;
  const g = gate(ctx);
  return g.run ? `I see it: **terraform-apply** started and it waits for you. ${link(g.run, 'Open the run')}, then click **Review deployments**.` : null;
}
