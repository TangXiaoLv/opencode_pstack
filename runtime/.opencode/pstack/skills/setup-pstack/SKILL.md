---
name: setup-pstack
description: Configure which models Pstack uses per role and at what reasoning budget. Detects available OpenCode models, writes model lines on role agents, and records the choices. Use for /setup-pstack, "configure pstack models", "pstack budget", or changing pstack's model choices.
---

# Setup pstack

Configure which model each Pstack role uses. Store the choices in `.opencode/pstack/models.json` and apply them to the `model:` line of each role agent. OpenCode binds a model to an agent ID, so a per-role model is a per-agent model.

## Steps

### 1. Detect available models

Run `opencode models` in the project root. That lists the model IDs the current runtime can use, as `provider/model`. A variant, when supported, is written `provider/model#variant`. If the command fails or returns nothing, ask the user to paste the IDs from the model picker. Never write a model you have not confirmed. The alias `inherit-parent` is always valid and means: remove the `model:` line so the role inherits the parent session model.

Do not assume a provider, model family, reasoning level, or variant. Only use values the runtime reports or the user explicitly confirms.

### 2. Load current state

Read `.opencode/pstack/models.json` if it exists. Otherwise start from these role defaults:

```
# budget: large (xhigh)
code: inherit-parent
arena-1: inherit-parent
arena-2: inherit-parent
arena-3: inherit-parent
review-1: inherit-parent
review-2: inherit-parent
review-3: inherit-parent
swarm-workers: inherit-parent
judgment-and-prose: inherit-parent
```

A role not in this list, such as `hardest tasks` or `architect runners`, is retired. Drop it and tell the user. Read the `model:` lines in `.opencode/agents/*.md`; the agent files are the runtime truth. If they disagree with `models.json`, the agent files win.

`code` covers feature, refactoring, bug-fix, perf-issue, and hillclimb. OpenCode has one `poteto-agent`, so those Cursor per-playbook roles collapse into one model here. Say that plainly. Arena and Interrogate keep independent seats, so their model diversity survives.

### 3. Budget, map, and confirm

**(a) Ask for a budget.** Prefer the `question` tool when the session provides it; otherwise ask in plain text. Offer these exact labels, and name the current budget when one is recorded. With no record, say that `large` matches the defaults.

- `large — xhigh reasoning`
- `medium — high reasoning`
- `small — medium reasoning`

**(b) Apply it.** Move each role's starting reasoning level by the budget: `large` keeps it, `medium` lowers it one step, `small` lowers it two steps, on the ladder `xhigh` > `high` > `medium` > `low`. A target at the bottom stays there. Then map the target to a confirmed variant. OpenCode variants are provider-specific: only use a `#variant` that `opencode models` reports or the user confirms. Never append a variant by assumption. If no confirmed variant matches, leave the variant off and say so. `inherit-parent` does not change.

**(c) Show the roles and confirm.** Show every role with its model and variant, marking any value not in the confirmed set as needing a choice. Show the exact `model:` line diff for each agent file. Ask whether to accept as-is or change specific roles. For panel roles, each seat is one agent, so the number of seats sets the fan-out. A seat on the parent's model is not a cross-vendor judge; keep the vendor rule from the **arena** skill. `swarm-workers` uses `poteto-agent` for a single-model fan-out; a model race uses the seats.

### 4. Validate

Every real model must appear in the confirmed set. `inherit-parent` always passes. A variant must be reported by the runtime or confirmed by the user. If a chosen value is not available, stop and ask again.

### 5. Write

Write `.opencode/pstack/models.json` with the budget and one line per role. Then update the `model:` line in the matching agent file:

- `code` → `.opencode/agents/poteto-agent.md`
- `arena-1`, `arena-2`, `arena-3` → `.opencode/agents/poteto-seat-1.md`, `poteto-seat-2.md`, `poteto-seat-3.md`
- `review-1`, `review-2`, `review-3` → `.opencode/agents/poteto-review-seat-1.md`, `poteto-review-seat-2.md`, `poteto-review-seat-3.md`
- `swarm-workers` and `judgment-and-prose` → record only; both use `poteto-agent`

For `inherit-parent`, remove the `model:` line. Keep every other line in the agent file. Overwrite `models.json` so re-runs stay idempotent. Never edit `.opencode/pstack/skills/`; a rebuild replaces it. Never write a Cursor model ID or a slug you did not confirm.

### 6. Confirm

Tell the user which role agents changed, that the model applies to new subagent sessions, and that re-running this skill updates the same files. Do not claim it changes an already-running child session.

### 7. Offer a verification skill (optional)

Check whether the project has a way to drive the real app for proof (a `verify-*` skill under `.opencode/skills/`, or an existing harness). If not, offer once: "want a project-local verification skill, so agents can drive the app the way a user does and prove changes work? I can generate one with the `create-verification-skill` skill." On yes, load the `create-verification-skill` skill with the `skill` tool and follow it. On no, move on without pushing.

### 8. Offer a formal verification skill (optional)

Check whether the project already has a formal verification skill (a project skill that runs a model checker, a proof, or another verifier against the code). If not, offer once: "want a formal verification skill, so agents can prove a key property of your code holds in every case in scope, not only the cases tests reach? I can generate one with the `create-formal-verification-skill` skill." On yes, load the `create-formal-verification-skill` skill with the `skill` tool and follow it. On no, move on without pushing.
