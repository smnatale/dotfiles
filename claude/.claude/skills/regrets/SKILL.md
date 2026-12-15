---
name: regrets
description: Start one or more agents that simulate the future with deterministic scripts and cited data, then report what we would regret about today's choices. Use for /regrets.
disable-model-invocation: true
---

I want to know what we'd regret about the choice we're making today. Send agents into the future to play it out and come back with the regrets.

First frame it: the choice we're making, the options or scenarios worth testing (including doing nothing when that's real), and the time horizons that matter. Start one fresh agent per option, in parallel, so each future plays out on its own. Give each one a clean brief of today's baseline: the option it's playing out, verified facts, fixed constraints and links to primary sources. Don't steer it toward defending or rejecting the choice.

Each agent should gather real data first: codebase measurements, logs, benchmarks, pricing, docs or current external data. Cite every source inline, in the analysis and in the scripts. Then write and run deterministic scripts to simulate what happens, such as cost, capacity, latency or growth models, failure checks, sensitivity sweeps or fixed-seed simulations. Numbers come from code, never mental math. Keep the scripts in the scratchpad, not the repo. Keep cited facts separate from assumptions, and check how the result moves when the key assumptions move.

We want concrete regrets: what compounded badly, broke, locked us in or closed off better options, each backed by script output and cited data. Mark which regrets are severe or permanent and which are cheap to undo, and name the early signal that would have caught each one in time. Say what we'd wish we had changed, hedged or chosen differently today.

With one agent, give me its findings directly. With several, keep each agent's findings and citations, then compare them side by side. Call out regrets that show up in more than one future, and tell me which choice leaves us with the least severe or permanent regret.
