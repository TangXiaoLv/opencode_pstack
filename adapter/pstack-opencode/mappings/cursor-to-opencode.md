# Cursor → OpenCode capability mapping

This is the adapter-side mapping used to justify each patch. The human-readable report is `docs/pstack-opencode/COMPATIBILITY.md`.

Status: **native**, **adapted**, **partial**, **not supported**.

| Cursor / Pstack | OpenCode | Status | Implementation |
|---|---|---|---|
| `SKILL.md` directory skill | `skills` source pointing at `.opencode/pstack/skills` | native | `.opencode/opencode.jsonc`; 60/60 skills generated |
| `/poteto-mode` | Markdown command with `agent: poteto-runner` | native | `.opencode/commands/poteto-mode.md` |
| `Task` / `subagent_type` | `subagent` tool + `.opencode/agents/<id>.md` | adapted | `poteto-runner` is the only orchestrator; child agents deny nesting |
| `poteto-agent` | `poteto-agent` subagent | adapted | Reads `poteto-mode` and `worker.md` by project path or skill ID |
| Cursor Custom Mode | `poteto-runner` session agent | partial | No cross-session mode object; session keeps the selected agent |
| TodoList | `todowrite` | native | `experimental.todo: true`; fallback checklist in the runner prompt |
| Per-agent model | `model:` frontmatter | adapted | `/setup-pstack` writes it; unset inherits the parent |
| Per-playbook role models | `poteto-agent.model` for all code roles | partial | One agent ID, one model; documented collapse |
| Multi-model Arena / Interrogate | `poteto-seat-*` and `poteto-review-seat-*` | adapted | Separate agent IDs; default `inherit-parent`, so same-model until configured |
| `AskQuestion` | `question` tool | native | Denied to subagents; primary agents can ask |
| `/loop` | bounded session iteration | not supported | Predicate, maximum rounds, stop condition; no fake command |
| Cursor Automations / Benny | none | not supported | Upstream pack kept in `vendor/` and copied as reference only |
| Cursor Bugbot | none | not supported | Review-thread rubric kept; Bugbot service not claimed |
| Cursor cloud agents | local git worktrees | adapted | `swarm`, `shipping`, `autopilot-full` |
| `~/.cursor/rules/pstack-models.mdc` | `.opencode/pstack/models.json` + agent `model:` | adapted | `/setup-pstack` |
| `~/.cursor/plugins/` lookup | skill ID `poteto-mode` | adapted | `poteto-agent` body |
| `~/.cursor/projects/*/agent-transcripts/` | `opencode session list/export` | partial | No per-worktree transcript file; `LAST_CHAT` optional |
| `cursor-team-kit` skills | external optional | not supported by default | Named only when installed; otherwise skip with a note |
| Cursor `/create-skill` | direct `SKILL.md` authoring | adapted | `authoring-a-skill`, `automate-me` |
| `make-bot-ui` Routines webhook | compatibility stub | not supported | Generated skill stops and explains |
| GitHub PR / CI | `gh` / `origin` CLI | native | No GitHub MCP bundled |
| Cursor worktrees | `git worktree` / OpenCode tools | adapted | Audit script reads `git worktree list` |

## Topology

```text
user
  │
  ▼
poteto-runner (primary, only orchestrator)
  ├── poteto-agent (implementation / investigation / verification)
  ├── poteto-seat-1..3 (Arena candidates, Swarm model seats)
  ├── poteto-review-seat-1..3 (Arena cross-judge, Interrogate reviewers)
  ├── poteto-readonly (read-only investigation)
  └── comment-sicko (read-only comment review)
```

All children deny the `subagent` action. `poteto-runner` allows only the IDs above. This matches OpenCode's default subagent depth of one and the Pstack rule that the receiving chat owns the playbook, todos, and every spawn.
