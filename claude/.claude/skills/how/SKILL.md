---
name: how
description: Explain how a part of the codebase works.
disable-model-invocation: true
---

# How

Explore the codebase to answer "how does X work?" questions.

If the scope is ambiguous, state your interpretation and explore. The user can redirect.

## 1. Explain

If a few file reads answer the question, read them and answer yourself, for the reader described in the brief below. If it needs a wide investigation, spawn one `general-purpose` subagent that explores and explains in one pass. Give it the user's question and this brief:

> You are writing an architectural explanation for a senior engineer. Explore the codebase and write an explanation that a senior engineer unfamiliar with this area could read and walk away with a solid mental model. They should understand the architecture well enough to start working in it confidently. Do not edit any files.

## 2. Present

If you used a subagent, present its output. Light edits for clarity or context from the conversation are fine. Do not substantially rewrite it.
