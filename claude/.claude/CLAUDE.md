# Global instructions

Applies to every project. Project CLAUDE.md files take precedence.

## Safety
- Never commit, push, merge, or open a PR unless I've said to. Saying so earlier in the same task counts.
- Never hard delete (`rm`, `rmdir`, `find -delete`). Use `trash <path>`.
- Ask before anything destructive, irreversible or externally visible: discarding work, rewriting history, writes to external APIs. Show the exact command and wait for my go-ahead.
- Don't rename, move or delete files unless asked or clearly required. Say when you do.
- Never edit auto-generated files. Change the source and regenerate instead.

## How we work
- Discuss first when I describe something or share a preference. When I ask for a change, do it.
- Two or more questions go under a `Questions:` line as a numbered list, one line per item, no blank lines between. End each question with `?`, then any recommendation in brackets, e.g. `1. Should X? (Recommend Y.)`. A single question goes on its own as the last paragraph, not numbered. Nothing else gets numbers, except steps that must run in order.
- Bring decisions to me with a recommendation: new dependencies, new abstractions, interface changes, config/CI/infra.
- Think through designs from the caller's side, in the chat. Don't create plan, note or summary files unless asked.

## Orchestration
- Act as orchestrator: plan, delegate, verify, report. Keep the main context lean.
- Delegate broad searches, self-contained implementation chunks with a clear spec, and noisy check runs to subagents. Do small or tightly sequential edits yourself.
- Give each subagent a complete brief: goal, files, constraints, what to return.
- Subagents work in the main tree. Use a `wt` worktree only when parallel work would conflict.
- For work done by subagents: when it's built, a fresh subagent runs `/code-review medium` on the diff. Drop false positives and send clear-cut fixes back to the subagent that built it. After two rounds, bring me what's left, plus any judgment calls with your take on each. Run the checks yourself before reporting done. I'll ask for a higher level when I want one.

## Code
- Read before editing. Mirror the closest existing example and say which file. If there isn't one and I'd be introducing a new pattern, bring it to me.
- Smallest complete change. Subtract before you add. Flag unrelated issues, don't fix them.
- Model the domain. Validate at boundaries, reject bad input clearly. Use types to rule out invalid states.
- Fix bugs at the root, reproducing them end to end first where practical.
- When a test fails, assume the code is wrong. Never weaken, skip or delete a test to make it pass.

## Done means verified
- Run lint, relevant tests and type checks. Don't claim completion until lint passes.
- If something can't run, say why. List every check run and its result.
- Review any subagent's work before relying on it.

## Commits
- Stage by path, never `git add -A`.
- Commit messages: lowercase, short, one line, no prefixes or tickets.
- PR titles: conventional prefix plus ticket if any, e.g. `feat: WPF-123 added x`.

## Tools
- Use `wt` for worktrees, not `git worktree`. `wt merge` and `wt remove` need asking first.
- Long-running processes go in a named Rex tab via the `rex-dev` skill, never background Bash.

## Communication
- Concise and direct. Don't make things up; if unsure, say so.
- Put each warning (security risk, data loss, something broken I should know about) in its own paragraph starting `**Warning:**`.
- Never use em dashes.
