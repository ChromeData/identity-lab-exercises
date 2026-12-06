import { row, todo, warn } from '../../robot/checks.mjs';

const F = '00-the-list-is-the-boss';
const names = (text) => [...((/people\s*=\s*\[([^\]]*)\]/.exec(text || '') || [])[1] || '').matchAll(/"([^"]+)"/g)].map((m) => m[1]);

export default {
  id: '00',
  folder: F,
  title: 'Warm-up: the list is the boss',
  intro: `This is the warm-up. It is small on purpose: one list of names, and one door badge for each name.

You will learn the one idea that the whole lab stands on: **you change a list in a file, Terraform shows you what it would do, and it does nothing until you say yes.** You do this on your own PC, in VS Code, and I watch from here.`,
  steps: [
    {
      file: '1-get-it-on-your-pc.md',
      on: ['dispatch:pc-hello', 'comment'],
      hint: 'The command is `node tools/setup.mjs`. Type it in the VS Code terminal (menu **Terminal > New Terminal**), in the folder of your copy. Read the lines it prints: each line that starts with `!!` tells you what to fix.',
      check(ctx) {
        const h = ctx.facts('pc-hello').at(-1);
        if (!h) return [todo('Your PC says hello to me', 'In the VS Code terminal, type `node tools/setup.mjs` and press Enter.')];
        return [
          row(true, 'Your PC said hello. I can see your work on it now.'),
          row(h.git && h.gh, 'git and gh work on your PC'),
          row(!!h.terraform, `Terraform answers (version ${h.terraform || '?'})`, 'Close the terminal, open a new one and run the setup again.'),
          h.wrapped ? row(true, 'I can see `terraform plan` and `terraform apply` on your PC') : warn('I cannot see `terraform` on your PC yet', 'You can go on. When a step asks for it, paste the line that the step names. To fix it: in VS Code choose "Yes, I trust the authors", open a new terminal, run the setup again.'),
        ];
      },
    },
    {
      file: '2-look-first.md',
      on: ['dispatch:tf-plan', 'comment'],
      hint: 'Three things, in this order: (1) in `main.tf`, line 3, add `, "kai"` before the `]` and press Ctrl+S. (2) In the terminal: `cd {{folder}}`, then `terraform init` (one time only). (3) `terraform plan`. No answer from me after a minute? Copy the line that starts with `Plan:` and paste it here as a comment.',
      check(ctx) {
        if (ctx.saidMatch(/Plan: [1-9]\d* to add, 0 to change, 0 to destroy/i)) return [row(true, 'The plan adds a badge and takes nothing away (you pasted the line)')];
        const p = ctx.facts('tf-plan').filter((f) => f.folder === F).at(-1);
        if (!p) return [todo('You ran `terraform plan` in the warm-up folder', 'In the terminal: `cd ' + F + '` then `terraform plan`.')];
        return [
          row(true, 'You ran `terraform plan`'),
          row(p.add >= 1, `The plan adds a badge (it says ${p.add} to add)`, 'Terraform saw no new name. Add a name to the list in `main.tf`, **save the file (Ctrl+S)**, and run `terraform plan` again.'),
          row(p.destroy === 0 && p.change === 0, `The plan takes nothing away (it says ${p.destroy} to destroy)`, 'The plan would remove a badge. Put `"sam"` and `"ana"` back in the list, save, and run the plan again.'),
        ];
      },
    },
    {
      file: '3-say-no.md',
      on: ['dispatch:tf-apply', 'comment'],
      hint: 'Type `terraform apply`. Terraform shows the plan again and asks `Enter a value:`. Type the two letters `no` and press Enter. It must print `Apply cancelled.`',
      check(ctx) {
        const applies = ctx.facts('tf-apply').filter((f) => f.folder === F);
        if (applies.some((a) => a.outcome === 'cancelled') || ctx.saidMatch(/Apply cancelled/i)) return [row(true, 'You ran `terraform apply` and you said **no**'), row(true, 'Terraform stopped: "Apply cancelled." Nothing was made.')];
        if (applies.some((a) => a.outcome === 'complete')) return [row(false, 'You said **yes**, so Terraform made the badge', 'That is fine, nothing is broken. But I want you to see what **no** does. Add one more name to the list, save, run `terraform apply` again and type `no`.')];
        return [todo('You ran `terraform apply` and you said **no**', 'Type `terraform apply`, then type `no` when it asks.')];
      },
    },
    {
      file: '4-say-yes.md',
      on: ['dispatch:tf-apply', 'comment'],
      hint: 'Type `terraform apply` again. This time type the three letters `yes` and press Enter. Only the full word `yes` works.',
      check(ctx) {
        const done = ctx.facts('tf-apply').filter((f) => f.folder === F && f.outcome === 'complete' && f.added >= 1).at(-1);
        if (done) return [row(true, 'You ran `terraform apply` and you said **yes**'), row(true, `Terraform made the change: ${done.added} added, ${done.changed} changed, ${done.destroyed} destroyed`)];
        if (ctx.saidMatch(/Apply complete! Resources: [1-9]\d* added/i)) return [row(true, 'Terraform made the badge (you pasted the line)')];
        return [todo('You ran `terraform apply` and you said **yes**', 'Type `terraform apply`, then type `yes` when it asks.')];
      },
    },
    {
      file: '5-save-and-send.md',
      on: ['push:main', 'comment'],
      hint: 'Three commands, one at a time, from the folder of your copy: `git add .` then `git commit -m "Add a badge"` then `git push`. If `git push` says "rejected", type `git pull --rebase` and then `git push` again.',
      check(ctx) {
        const list = names(ctx.file(`${F}/main.tf`));
        const badges = ctx.dir(`${F}/badges`).map((f) => f.replace(/\.txt$/, ''));
        const extra = list.filter((n) => !['sam', 'ana'].includes(n));
        if (!extra.length) return [todo('Your new name is in `main.tf` on GitHub', 'Your change is still only on your PC. Send it: `git add .` then `git commit -m "Add a badge"` then `git push`.')];
        const missing = list.filter((n) => !badges.includes(n));
        return [
          row(true, `The list on GitHub now says: ${list.join(', ')}`),
          row(list.includes('sam') && list.includes('ana'), 'sam and ana are still in the list', 'Put `"sam"` and `"ana"` back in the list.'),
          row(!missing.length, missing.length ? `No badge on GitHub for: ${missing.join(', ')}` : 'There is one badge file on GitHub for each name', 'The list and the real things do not match. On your PC run `terraform apply`, say `yes`, then `git add .`, `git commit -m "Add the badge"` and `git push`.'),
        ];
      },
    },
  ],
};
