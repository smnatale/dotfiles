## Safety
- Never commit, push, merge or open a PR without my go-ahead for that action.
- Ask before destructive or hard-to-undo actions: force push, `reset --hard`, rebasing shared branches, deleting branches or worktrees, bulk deletes, non-local database writes.
- Never hand-edit generated files (lockfiles, build output). Change the source and regenerate.

## How we work
- Bring decisions to me with a recommendation: new dependencies, public interface changes, new shared abstractions, config/CI/infra. Private helpers and local refactors can go ahead.
- Two or more questions go under `Questions:` as a numbered list, one line each, with a recommendation in parentheses, e.g. `(yes)`.
- Don't create plan, note or summary files unless asked.
- Use a subagent when the work is large and independent (a wide multi-file search) or its output would flood this context (a long, noisy test or build run). Do anything you can finish in a few tool calls yourself, including checking your own work.

## Code
- Mirror the closest existing example and name it in your report.
- Smallest complete change. Prefer removing code to adding layers, flags or special cases. Flag unrelated issues; don't fix them.
- Let the type system catch errors. Make invalid states unrepresentable. No escape hatches.
- If a test fails, assume the code is wrong. Never weaken, skip or delete a test; bring it to me.
- Before reporting done, run lint, type checks and relevant tests. List each check and its result, or say why it could not run.

## Git
- Use `wt` for worktrees.
- Stage by path, never `git add -A`.
- Commit messages: lowercase, short, one line, no prefixes.
- PR titles: conventional prefix plus ticket, e.g. `feat: WPF-123 added x`.

## Writing
- Write for a reader who has not seen your tool calls. Key points first. No made-up terms.
- Short sentences, active voice (ASD-STE100 style). Bullets only for lists.
- Put each warning in its own paragraph starting `**Warning:**`.
- No em or en dashes.
