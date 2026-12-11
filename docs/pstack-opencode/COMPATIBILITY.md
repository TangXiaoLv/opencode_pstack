# Cursor Pstack → OpenCode compatibility

Upstream baseline: `https://github.com/cursor/plugins.git`, branch `main`, commit `8b41f6814e682e6c9614ab8537724a0dc72bdc3a`, synced 2026-12-11. Pstack version `0.15.51`.

Status labels:

- **Native** — the OpenCode runtime provides the capability, and this adapter uses it.
- **Adapted** — the capability exists with a documented behavior change.
- **Partial** — some of the original behavior is preserved; the missing part is named.
- **Not supported** — no honest equivalent exists; the adapter says so at runtime.

## Capability mapping

| Cursor / Pstack capability | OpenCode implementation | Status | Evidence and limits |
|---|---|---|---|
| Agent Skills / `SKILL.md` | `.opencode/pstack/skills/<id>/SKILL.md`, registered as a `skills` source | Native | 60/60 upstream skills present; all support files copied. `verify-migration.sh` checks IDs, frontmatter, playbooks, principles, and links. |
| `/poteto-mode` entry | `.opencode/commands/poteto-mode.md` selects `poteto-runner` and loads the skill by ID | Native | Command loads `poteto-mode` with the `skill` tool. Runtime test T1/T2. |
| Skill invocation by name | `skill` tool with the exact ID; `@skill-id` mention also works | Native | All skills set `disable-model-invocation: true` except `setup-pstack`, matching upstream. Explicit loading still works. |
| Cursor `Task` / `subagent_type` | OpenCode `subagent` tool plus `.opencode/agents/<id>.md` | Adapted | Child sessions are fresh and always background; the parent gets a report. No `model` or `readonly` parameter per call; those are agent-level settings. |
| `poteto-agent` | `poteto-agent` subagent, mode `subagent` | Adapted | Body rewritten for OpenCode paths and `skill` IDs; still reads `poteto-mode` and `worker.md` before work. |
| Cursor Custom Mode | Select `poteto-runner` as the session agent | Partial | No mode that persists across sessions the way Cursor Custom Modes do. `/poteto-mode` selects the agent for that message; the session keeps it until switched. |
| Cursor TodoList | `todowrite` with `experimental.todo: true` | Native | Runtime test T3 calls `todowrite` successfully. The runner falls back to a numbered reply list if the tool is absent. |
| Per-agent model | `model: provider/model#variant` in agent frontmatter | Adapted | `/setup-pstack` writes the lines. Unset means inherit the parent model. |
| Cursor per-playbook role models | Collapsed into `poteto-agent.model` | Partial | OpenCode binds one model per agent ID, so `feature`, `refactoring`, `bug-fix`, `perf-issue`, and `hillclimb` share one model. This is a documented loss of granularity, not a hidden one. |
| Multi-model Arena / Interrogate | `poteto-seat-1..3` (write) and `poteto-review-seat-1..3` (read-only), each with its own model line | Adapted | The skills keep the independent-candidate and cross-judge method. Seats default to `inherit-parent`; until `/setup-pstack` assigns distinct models, the run is same-model parallel, not multi-model. The skills require saying which case applies. |
| `/setup-pstack` | Adapted skill and command; writes `models.json` and agent `model:` lines | Adapted | Detects models with `opencode models`; never invents a model or variant; shows the diff and asks before writing. |
| Cursor `/loop` | Bounded in-session iteration with an explicit predicate, maximum rounds, and stop condition | Not supported | No built-in loop command is claimed. The playbooks say the limitation in place. |
| Cursor Automations | None | Not supported | The upstream `automations/benny/` pack is preserved in `vendor/` and copied as reference only. It is not registered as a skill. |
| Benny | None | Not supported | Same as Automations. Setup instructions remain in `vendor/` for audit. |
| Cursor Bugbot | None bundled | Not supported | The Babysit playbook still triages ordinary review-thread comments with `poteto-mode/references/bugbot-triage.md`; the reference now says Bugbot is not running. |
| Cursor cloud agents | Local git worktrees | Adapted | `swarm`, `shipping`, and `autopilot-full` use local worktrees. No cloud isolation is claimed. |
| `cursor-team-kit` `deslop`, `control-ui`, `control-cli` | External, optional | Not supported by default | The skills name them only when installed; otherwise the text says to skip or use a named driver. They are not vendored. |
| Cursor `/create-skill` | Direct `SKILL.md` authoring | Adapted | No built-in equivalent. `authoring-a-skill` and `automate-me` now author the file directly. |
| `AskQuestion` | `question` tool | Native | Available to `poteto-runner` and primary agents; subagents deny it so they make reversible choices themselves. |
| Transcripts under `~/.cursor/projects/` | `opencode session list --format json` and `opencode session export <id>` | Partial | Session export is real and tested. There is no per-worktree transcript file, so `worktree-audit.sh` leaves `LAST_CHAT` as `-` unless `PSTACK_TRANSCRIPTS_DIR` is set. |
| GitHub PR / CI / merge | `gh` or `origin` CLI, as the playbooks already specify | Native | No GitHub MCP is bundled. If neither CLI is authenticated, the step reports blocked. |
| Cursor worktrees | `git worktree` and OpenCode's worktree tools | Adapted | `worktree-audit.sh` reads `git worktree list`. Cleanup remains human-gated. |
| `make-bot-ui` (Cursor Routines webhook) | Compatibility stub | Not supported | The generated skill stops and says the capability was not migrated. The upstream body is in `vendor/`. |
| `statechart` scripts | Unchanged scripts under the skill | Native | TLA+/Lean tooling is language-level, not Cursor-specific. |
| `watch-pr` scripts | Unchanged GitHub watcher | Native | Still requires `gh` and network access. |

## External dependency inventory

References are upstream paths; the adapted copy keeps the same relative paths.

| Dependency | Reference | OpenCode equivalent | Handling | Verified |
|---|---|---|---|---|
| Cursor model slugs (`claude-opus-*`, `claude-fable-*`, `gemini-*`, `grok-*`) | `agents/poteto-agent.md:5`; `skills/poteto-mode/SKILL.md:88-96`; `skills/setup-pstack/SKILL.md`; `skills/arena/SKILL.md:17,28`; `skills/swarm/SKILL.md:22`; playbooks `feature`, `bug-fix`, `perf-issue`, `refactoring`, `hillclimb`, `eval` | `model:` on agent files; `/setup-pstack` uses `opencode models` | Replaced | T5 (setup dry run) |
| `~/.cursor/rules/pstack-models.mdc` | `skills/setup-pstack/SKILL.md`; `skills/arena/SKILL.md`; `skills/swarm/SKILL.md`; `skills/poteto-help/SKILL.md` | `.opencode/pstack/models.json` + agent `model:` lines | Replaced | Static verify + T5 |
| Cursor `Task` / `subagent_type` / `run_in_background` / `readonly` / cloud env / `cloud_base_branch` | `skills/poteto-mode/SKILL.md`; `skills/arena`; `skills/swarm`; `skills/interrogate`; `skills/how`; `skills/no-comments` | `subagent` tool with agent IDs; local worktrees | Replaced | T6/T7 |
| `~/.cursor/plugins/` lookup | `agents/poteto-agent.md` | Load `poteto-mode` by skill ID | Replaced | T6 |
| `~/.cursor/projects/*/agent-transcripts/` | `skills/recall`; `skills/show-me-your-work`; `skills/automate-me`; playbooks `session-pickup`, `eval`; `skills/poteto-mode/scripts/worktree-audit.sh` | `opencode session list/export`; optional `PSTACK_TRANSCRIPTS_DIR` | Replaced/partial | T8 |
| Cursor `/loop` | `skills/poteto-mode/playbooks/autonomous-run.md`, `shipping.md`, `autopilot-full.md`, `visual-parity.md`; `skills/poteto-mode/playbooks/bug-fix.md`; `poteto-help/references/*.md` | Bounded in-session loop | Replaced with explicit limitation | Static verify |
| Cursor `/create-skill` | `skills/poteto-mode/playbooks/authoring-a-skill.md`; `skills/automate-me/SKILL.md` | Direct `SKILL.md` authoring | Replaced | Static verify |
| `cursor-team-kit` (`deslop`, `control-ui`, `control-cli`) | `skills/poteto-mode/SKILL.md`; `playbooks/opening-a-pr.md`; `playbooks/shipping.md`; `playbooks/autopilot-full.md`; `skills/poteto-help/SKILL.md` | None bundled | Optional external; skip with a note | Not tested |
| Cursor Automations / Benny | `automations/benny/**` | None | Not migrated; reference copy only | NOT SUPPORTED |
| Cursor Bugbot | `skills/poteto-mode/references/bugbot-triage.md`; `playbooks/babysit.md` | None | Rubric retained for ordinary review threads; service not claimed | NOT SUPPORTED |
| Cursor Routines webhook (`api2.cursor.sh`, `update_state`, `SendToUser`) | `skills/make-bot-ui/SKILL.md` | None | Compatibility stub | NOT SUPPORTED |
| GitHub CLI (`gh`) / Origin CLI | `playbooks/babysit.md`, `shipping.md`, `opening-a-pr.md`; `scripts/watch-pr/` | Same tools | Kept | Not exercised without a real PR |
| `opencode models` | New `skills/setup-pstack/SKILL.md` | Native CLI | Kept | T5 |
| `opencode session list/export` | Adapted recall/session/eval guidance | Native CLI | Kept | T8 |
| `todowrite` | Adapted `poteto-mode`, `arena`, `swarm`, `figure-it-out` | `experimental.todo: true` | Kept | T3 |
| `question` tool | Adapted `automate-me`, `setup-pstack`, `autonomous-run` | Native | Kept | T5 (tool available; no forced prompt) |

## Deliberate behavior changes

1. **Subagent topology is one level.** `poteto-runner` is the only orchestrator. `poteto-agent`, seats, reviewers, and `comment-sicko` deny the `subagent` action. `autopilot-full` now says the runner runs the verification swarm, not the PR owner.
2. **Background is automatic.** OpenCode always runs subagents in the background; the parent reads the report. There is no `run_in_background` flag to pass.
3. **No per-call model or readonly fields.** Those are set on the agent definition, not the call. Read-only reviewers deny `edit`; they can still run shell commands to prove findings, but their prompt forbids writing to the project tree.
4. **Per-playbook code models collapse.** One `poteto-agent` model covers feature, refactoring, bug fix, perf, and hillclimb. This is stated in `setup-pstack` and here; it is not presented as full fidelity.
5. **Panel seats need explicit configuration.** Without `/setup-pstack`, seats inherit the parent model. The skills call that same-model parallel, not multi-model.
6. **No Cursor-only services.** Automations, Benny, Bugbot, Routines webhooks, and cloud agents are not emulated. The adapter stops or skips those steps.
7. **Todos require `experimental.todo`.** The shipped config enables it. If a user disables it, the runner uses a numbered reply list and updates it at each phase.
