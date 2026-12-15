---
name: repro
description: Reproduce a bug, find its cause, fix it, and prove the fix works. Use whenever I report a bug, paste an error, or say something is broken, before changing any code.
---

Never fix a bug you have not reproduced. A guessed fix is worse than no fix.

1. State the bug as a claim you can check: "with input or state A, it does B, but it should do C". If A, B or C is unclear, ask me before going on.
2. Reproduce it as close to real use as is cheap, in this order of preference:
   - a script that calls the real code
   - a failing test
   - the running app, through the `rex-dev` or `run` skill

   Paste the output that shows the failure.
3. If you cannot reproduce it, add logging once to narrow it down. If it still does not reproduce, remove the logging, report what you tried, and stop. Do not fix it.
4. Find the cause, not the symptom. Name the `file:line` where the behaviour goes wrong. The cause must explain the whole reproduction. If it explains only part, keep looking.
5. If the repo has tests near the affected code, turn the reproduction into a failing test in that framework. Run it and confirm it fails for the bug, not for a setup error. If there are no tests nearby, keep the script in the scratchpad and do not add a test setup.
6. Fix it with the smallest change. Never edit an existing test to make it pass.
7. Verify: the new test passes, the original reproduction now gives C, and lint, type checks and related tests pass.
8. Report:
   - the claim
   - the reproduction output, before and after
   - the cause, with `file:line`
   - the fix
   - each check that ran and its result
