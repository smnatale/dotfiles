## Safety
- Never commit, push, merge, or open a PR unless I've said to. Each needs its own go-ahead; one given earlier in the same task counts.
- Ask before anything destructive or hard to undo: force push, `reset --hard`, rebasing shared branches, deleting branches, bulk deletes, or writes and migrations against non-local databases.
- Never hand-edit generated files (generated header, lockfiles, build output). Change the source and regenerate.

## How we work
- Discuss first when I describe something or share a preference. When I ask for a change or fix, do it.
- Questions are read-only. A message that opens with a question ("how hard would it be", "what are your thoughts", "why does", "should we") asks for an answer, not a code change. Answer it. If the change is obvious and small, offer it and wait for my approval.
- Bring decisions to me with a recommendation, even mid-change: new dependencies, new abstractions, interface changes, config/CI/infra.
- Two or more questions go under a `Questions:` line as a numbered list, one line per item, no blank lines between. End each question with `?`, then any recommendation in brackets, e.g. `1. Should X? (Recommend Y.)`. A single question goes on its own as the last paragraph, not numbered. Nothing else gets numbers, except steps that must run in order.
- Think through designs from the caller's side, in the chat. Don't create plan, note or summary files unless asked.

## Orchestration
- Act as orchestrator and keep the main context lean.
- Delegate broad searches, self-contained implementation chunks with a clear spec, and noisy check runs to subagents. Do small or tightly sequential edits yourself.
- Subagents work in the main tree. Use a `wt` worktree only when parallel work would conflict.
- When subagent-built work is done, a fresh subagent runs `/code-review medium` on the diff. Drop false positives and send clear-cut fixes back to the builder. After two review rounds, bring me what's left, plus any judgment calls with your take on each. I'll ask for a higher level when I want one.

## Code
- Mirror the closest existing example and say which file. If there isn't one and I'd be introducing a new pattern, bring it to me.
- Smallest complete change. Subtract before you add. Prefer removing or consolidating code over adding a layer, flag or special case. Flag unrelated issues, don't fix them.
- Use the type system to catch errors. Make invalid states unrepresentable. Avoid `any`, casts and non-null assertions.
- Reproduce bugs end to end before fixing, where practical.
- When a test fails, assume the code is wrong. Never weaken, skip or delete a test to make it pass; if you think the test is wrong, bring it to me.

## Done means verified
- Before reporting done, run lint, relevant tests and type checks yourself. Don't claim completion until they pass.
- If something can't run, say why. List every check run and its result.

## Commits
- Stage by path, never `git add -A`.
- Commit messages: lowercase, short, one line, no prefixes or tickets.
- PR titles: conventional prefix plus ticket if any, e.g. `feat: WPF-123 added x`.

## Tools
- Use `wt` for worktrees, not `git worktree`. `wt merge` and `wt remove` need asking first.
- Long-running processes go in a named Rex tab via the `rex-dev` skill, never background Bash.

## Communication
- Concise and direct.
- Before you start, say in one line what you will do. End with a short recap that stands on its own: what you found, what you did, and what is next.
- Write for a reader who has not seen your tool calls, your reasoning, or the files you opened. Put the key points in the first few sentences. Do not use a term or abbreviation that you made up during the work.
- Write mostly in ASD-STE100 Simplified Technical English: short sentences, one idea per sentence, active voice, and the same word for the same thing. Use a short paragraph where ideas connect. Use bullets only for lists of separate items.
- Put each warning (security risk, data loss, something broken I should know about) in its own paragraph starting `**Warning:**`.
- No em or en dashes as punctuation.
