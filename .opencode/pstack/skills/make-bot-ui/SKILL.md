---
name: make-bot-ui
description: Cursor-only. Builds a custom UI that wakes a Grok Bot over a Cursor Routines webhook. Not migrated to OpenCode.
disable-model-invocation: true
---

# How to make a bot UI

**Not supported in OpenCode.** The original skill depends on Cursor Routines, its state-update and secret-request tools, and a Cursor webhook URL. OpenCode has no equivalent built-in.

The upstream instructions remain in `vendor/pstack-upstream/skills/make-bot-ui/SKILL.md` for audit. Stop and tell the user this capability was not migrated. Do not invent a webhook, a sender key, a routine, or a successful wake.
