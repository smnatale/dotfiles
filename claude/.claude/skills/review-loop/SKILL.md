---
name: review-loop
description: Review work a subagent built, send the clear fixes back to it, and repeat at most twice. Use when subagent-built work is done, before reporting it to me.
---

The builder is the subagent that wrote the code. Reviewers are fresh subagents that only read. Never commit during the loop.

1. Find the diff. Use the working tree changes against the base branch, or the commits the builder made. Note the files it covers.
2. Spawn a fresh subagent to run `/code-review medium` on that diff. Give it the diff scope and the goal of the change, not the builder's reasoning. It reports findings and edits nothing. Use a higher level only when I ask for one.
3. Check each finding against the code yourself. Sort it:
   - false positive: drop it
   - clear-cut fix: one obvious correct change
   - judgment call: more than one reasonable answer, or it changes scope or an interface
4. Send the clear-cut fixes to the builder with `SendMessage`, so it keeps its context. If the builder is gone, spawn a new one with the findings as the spec. The builder runs lint, type checks and relevant tests after it fixes them.
5. Repeat steps 2 to 4 once with a new reviewer on the updated diff. Stop after two rounds, or earlier if a round finds nothing.
6. Report to me:
   - what the reviews found and what the builder fixed
   - what is still open after two rounds
   - each judgment call, with your recommendation
   - each check that ran and its result
