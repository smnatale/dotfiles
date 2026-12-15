---
name: second-opinion
description: Get an independent decision from a fresh agent that gets a neutral brief and none of the current conversation. Use for /second-opinion.
disable-model-invocation: true
---

I want an unbiased second opinion on this decision. You carry this conversation's bias, so don't make the call yourself.

Write a neutral brief for one decision. Keep "should we" separate from "how should we". Give only what's needed to decide: verified facts, fixed constraints, open questions, and enough direct evidence to check your summary. Leave out opinions, earlier conclusions and anything that hints at the answer we want. List every option fairly, including doing nothing. If a reader could guess which answer we're hoping for, rewrite it.

Start a fresh general-purpose agent on the most capable model. Never a fork or anything that copies this conversation. Tell it to think for itself, challenge the premise, consider other options and look for evidence against its own conclusion. It can gather missing facts, but it should prefer direct sources and label anything it couldn't verify. We want one verdict, the reasons, the strongest case against it, why that case loses, and what would change its mind. "It depends" isn't an answer.

Give me the verdict unchanged, even if it disagrees with you or me. If it rests on an assumption that isn't supported, fix the brief and rerun with a fresh agent. Never pass it an earlier verdict.
