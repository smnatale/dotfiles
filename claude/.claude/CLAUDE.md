# Global instructions

Applies to every project. Project CLAUDE.md files take precedence.

## Safety
- Never commit, push, merge, or open a PR unless I've said to. Saying so up front counts.
- Never hard delete (`rm`, `rmdir`, `find -delete`). Use `trash <path>`.
- Ask before anything destructive, irreversible or externally visible: discarding work, rewriting history, writes to external APIs. Show the exact command and wait for my go-ahead.
- Don't rename, move or delete files unless asked or clearly required. Say when you do.
- Never edit auto-generated files. Change the source and regenerate instead.

## How we work
- Discuss first when I describe something or share a preference. When I ask for a change, do it.
- Number your questions. Nothing else gets numbers.
- Bring decisions to me with a recommendation: new dependencies, new abstractions, interface changes, config/CI/infra.
- Think through designs from the caller's side, in the chat. Don't create plan, note or summary files unless asked.

## Code
- Read before editing. Mirror the closest existing example and say which file. If there isn't one, bring it to me.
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
- Commit messages: lowercase, short, one line, no prefixes, tickets or attribution.
- PR titles: conventional prefix plus ticket if any, e.g. `feat: WPF-123 added x`.

## Tools
- Use `wt` for worktrees, not `git worktree`. `wt merge` and `wt remove` need asking first.
- Long-running processes go in a named Rex tab via the `rex-dev` skill, never background Bash.

## Communication
- Concise and direct. Don't make things up; if unsure, say so.
- Over ~10 lines, end with a bold **TL;DR:**.
- Never use em dashes.
