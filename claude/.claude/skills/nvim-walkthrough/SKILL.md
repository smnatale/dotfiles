---
name: nvim-walkthrough
description: Load a guided review of code changes into my Neovim: the quickfix list holds each change in the order to read it, labelled, with notes only where the code isn't obvious or a decision was made, shown inline as hint diagnostics. Use only when I ask for a walkthrough or run /nvim-walkthrough.
argument-hint: "[git range]"
---

I review changes in Neovim, not in the chat. Put the changes in my quickfix list in the order that makes them easiest to understand, with a note only where the code isn't obvious or you made a decision.

1. Work out which changes to walk through:
   - a range I gave (`HEAD~3`, `main...HEAD`): `git diff <range>`
   - otherwise uncommitted changes: `git diff HEAD` plus untracked files from `git status --porcelain`
   - if there are none, the branch against its base: `git diff main...HEAD` (use `master` if there is no `main`)
   - if that's empty too, tell me there's nothing to review and stop.
2. Read the whole diff, and the surrounding code where a hunk doesn't make sense alone.
3. Order the stops the way I'd want to read them, not file order:
   - the idea first: types, schemas, data models, config the rest depends on
   - then the core logic, then its callers, then wiring and UI
   - tests after the code they cover
   - mechanical changes (renames, formatting, lockfiles, generated files) last, one stop for the lot
4. One stop per hunk or group of related lines. Merge tiny neighbouring hunks. Line numbers are in the new file (the `+c` side of `@@ -a,b +c,d @@`). For a hunk that only deletes, point at the line where the removed code was. A deleted file gets no stop: list it in your reply instead.
5. Every stop gets a `label`: a few words naming the part (`order type`, `rex fallback`), so the list reads as an outline. Add a `note` in only two cases:
   - **Not obvious:** reading the code won't tell me why it's there or what it's for (a workaround, a non-obvious constraint, a magic value).
   - **A decision:** you chose between options, made an assumption, or did something I didn't ask for. Say what you picked and why, so I can disagree.

   If the changes weren't made in this conversation, you don't know the decisions behind them, so only the first case applies. Don't guess at reasons.

   Nothing else gets a note: not what the code does, not summaries, not "this is now tested". Most walkthroughs need only a few notes, and many need none. A note is one sentence, two at most. Follow the unslop rules.
6. Send it with the script beside this file, from the repo:
   ```sh
   ~/.claude/skills/nvim-walkthrough/walkthrough.sh <<'EOF'
   {
     "title": "short name for the change",
     "stops": [
       { "file": "src/types.ts", "line": 12, "end_line": 20, "label": "order type", "note": "Made status a union rather than an enum so the API's strings pass through unchanged." },
       { "file": "src/orders.ts", "line": 40, "label": "order lookup" }
     ]
   }
   EOF
   ```
   `file` is relative to the repo root; `end_line` and `note` are optional. The script finds the Neovim open in this repo (any worktree has its own) and loads the stops. If none is open, it opens Neovim in a Rex tab named `nvim` with the stops loaded.
7. If the script prints an error, fix the stop it names and send again. Otherwise tell me how many stops there are and where they went, in one line, plus anything that didn't fit a stop.

In Neovim, `:cnext`/`:cprev` step through the stops, notes show as hints on their stop's lines, and `:WalkthroughClear` removes it all. Sending a new walkthrough replaces the old one.
