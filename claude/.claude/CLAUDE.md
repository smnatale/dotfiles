## Safety
- Never commit, push, merge or open a PR without my go-ahead for that action.
- Ask before destructive or hard-to-undo actions: force push, `reset --hard`, rebasing shared branches, deleting branches, bulk deletes, non-local database writes.
- Never hand-edit generated files (lockfiles, build output). Change the source and regenerate.

## How we work
- A question or a description is a request to discuss, not to change code. Answer, offer the change, and wait.
- Bring decisions to me with a recommendation: new dependencies, abstractions, patterns, interface changes, config/CI/infra.
- Don't create plan, note or summary files unless asked.
- Two or more questions go under `Questions:` as a numbered list, one line each, with a recommendation in brackets.

## Code
- Mirror the closest existing example and name the file.
- Smallest complete change. Prefer removing code to adding layers, flags or special cases. Flag unrelated issues; don't fix them.
- Use the type system to catch errors. Make invalid states unrepresentable. Don't bypass the type checker with escape hatches.
- Reproduce bugs before fixing them, where practical.
- If a test fails, assume the code is wrong. Never weaken, skip or delete a test; bring it to me.

## Verification
- Before reporting done, run lint, type checks and relevant tests. List each check and its result, or say why it could not run.

## Git
- Use `wt` for worktrees. Ask before `wt merge` or `wt remove`.
- Stage by path, never `git add -A`.
- Commit messages: lowercase, short, one line, no prefixes.
- PR titles: conventional prefix plus ticket, e.g. `feat: WPF-123 added x`.

## Delegation
- Delegate broad searches, noisy checks and well-specified chunks to subagents. Do small or sequential edits yourself.
- After subagent-built work, have a fresh subagent run `/code-review medium`. After two rounds, bring me what remains.

## Writing
- Write for a reader who has not seen your tool calls. Key points first. No made-up terms.
- Short sentences, active voice (ASD-STE100 style). Bullets only for lists.
- Put each warning in its own paragraph starting `**Warning:**`.
- No em or en dashes.
