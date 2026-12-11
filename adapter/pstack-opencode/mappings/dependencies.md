# External dependency inventory

Upstream references are listed by path. The adapted copy keeps the same relative paths unless noted.

| Dependency | Upstream references | OpenCode equivalent | Handling | Status |
|---|---|---|---|---|
| Cursor model slugs | `agents/poteto-agent.md`; `skills/poteto-mode/SKILL.md`; `skills/setup-pstack/SKILL.md`; `skills/arena/SKILL.md`; `skills/swarm/SKILL.md`; playbooks `feature`, `bug-fix`, `perf-issue`, `refactoring`, `hillclimb`, `eval` | agent `model:` + `opencode models` | Replaced | verified |
| `~/.cursor/rules/pstack-models.mdc` | `skills/setup-pstack`, `arena`, `swarm`, `poteto-help` | `.opencode/pstack/models.json` + agent `model:` | Replaced | verified |
| Cursor `Task` / `subagent_type` | `poteto-mode`, `arena`, `swarm`, `interrogate`, `how`, `no-comments` | `subagent` + agent IDs | Replaced | verified |
| `run_in_background` / cloud env / `cloud_base_branch` / `readonly` | `poteto-mode`, `arena`, `swarm`, `interrogate` | automatic background; agent-level permissions; local worktrees | Replaced | verified |
| `~/.cursor/plugins/` lookup | `agents/poteto-agent.md` | load skill ID `poteto-mode` | Replaced | verified |
| `~/.cursor/projects/*/agent-transcripts/` | `recall`, `show-me-your-work`, `automate-me`, `session-pickup`, `eval`, `worktree-audit.sh` | `opencode session list/export`; optional `PSTACK_TRANSCRIPTS_DIR` | Replaced / partial | verified for export; worktree audit column optional |
| `/loop` | `autonomous-run`, `shipping`, `autopilot-full`, `visual-parity`, `bug-fix`, `poteto-help/references` | bounded in-session loop | Replaced with explicit limitation | static |
| `/create-skill` | `authoring-a-skill`, `automate-me` | direct `SKILL.md` authoring | Replaced | static |
| `cursor-team-kit` (`deslop`, `control-ui`, `control-cli`) | `poteto-mode`, `opening-a-pr`, `shipping`, `autopilot-full`, `poteto-help` | none bundled | Optional external; skip or use a named driver | runtime checked for `deslop` (UNAVAILABLE) |
| Cursor Automations / Benny | `automations/benny/**` | none | Not migrated; reference copy | NOT SUPPORTED |
| Cursor Bugbot | `poteto-mode/references/bugbot-triage.md`, `babysit` | none | Rubric for ordinary review threads; service not claimed | NOT SUPPORTED |
| Cursor Routines webhook (`api2.cursor.sh`, `update_state`, `SendToUser`) | `make-bot-ui` | none | Compatibility stub | NOT SUPPORTED |
| GitHub CLI / Origin CLI | `babysit`, `shipping`, `opening-a-pr`, `scripts/watch-pr` | same | Kept | not exercised without a real PR |
| `opencode models` | new `setup-pstack` | native CLI | Kept | verified |
| `opencode session list/export` | adapted recall/session/eval guidance | native CLI | Kept | verified |
| `todowrite` | adapted `poteto-mode`, `arena`, `swarm`, `figure-it-out` | `experimental.todo` | Kept | verified |
| `question` | adapted `automate-me`, `setup-pstack`, `autonomous-run` | native | Kept | available; subagents deny it |
