# Migration record

## 1. Baseline

| Item | Value |
|---|---|
| Upstream | `https://github.com/cursor/plugins.git` |
| Branch | `main` |
| Commit | `8b41f6814e682e6c9614ab8537724a0dc72bdc3a` |
| Sync time | 2026-12-11T03:39:58Z (remote clone) |
| Pstack version | `0.15.51` (`plugin.json`, `.cursor-plugin/plugin.json`) |
| Snapshot | `vendor/pstack-upstream/` |
| Snapshot files | 643 upstream files + `.sync.json` |
| Skills | 60 |
| Principles | 24 |
| Playbooks | 22 |
| Agents | 2 (`poteto-agent`, `comment-sicko`) |
| Guide pages | 11 Markdown files plus images |
| Benny automation files | 12 (not migrated) |
| Adapter version | 1.0.0 |

The commit SHA is the reproducible baseline. `main` is not sufficient because it moves.

## 2. Audit findings

The full `pstack/` tree was traversed, not just README examples.

- 60 skill directories, each with `SKILL.md`.
- 24 `principle-*` leaf skills. The other 36 skills are workflows or utilities.
- 22 playbooks under `skills/poteto-mode/playbooks/`.
- Runtime-specific material was concentrated in:
  - `agents/poteto-agent.md` (Cursor model slug, `~/.cursor/plugins/` lookup, `Task` language).
  - `skills/poteto-mode/SKILL.md` (`subagent_type`, `Task`, `run_in_background`, Cursor model IDs, `~/.cursor/rules`, `cursor-team-kit`, Custom Mode).
  - `skills/setup-pstack/SKILL.md` (writes `~/.cursor/rules/pstack-models.mdc`).
  - `skills/arena`, `swarm`, `interrogate` (subagent fields, model routing, cloud environments).
  - `skills/recall`, `show-me-your-work`, `automate-me`, playbooks `session-pickup` and `eval` (Cursor transcript paths).
  - `skills/poteto-mode/scripts/worktree-audit.sh` (Cursor transcript directory).
  - `skills/make-bot-ui` (Cursor Routines webhook, `update_state`, `SendToUser`).
  - `automations/benny/**` (Cursor Automations).
- All 60 skills are present. No principle or playbook was dropped. `make-bot-ui` is the one generated body replaced by a compatibility stub, because it depends entirely on Cursor Routines; its upstream body remains in `vendor/pstack-upstream/skills/make-bot-ui/SKILL.md`.
- Every local difference is represented by a patch in `adapter/pstack-opencode/patches/` or by an adapter-owned agent/command source.

## 3. Phase 0 — safe workspace

The workspace root is not a Git repository, so no migration branch could be created. The work was isolated instead:

- All generated files live under `opencode/`, which did not exist before the migration.
- No user `.opencode/`, `opencode.jsonc`, skills, agents, or commands existed to overwrite.
- The upstream checkout under `plugins/` was only read; its `pstack/` tree was copied, not modified.
- OpenCode version at migration time: CLI `2.4.6`, background server `2.5.1`.
- The generated config starts from a template. The build script merges an existing config instead of replacing it; this was tested with a config containing comments, a custom `model`, other skills, and `experimental.todo: false`.

## 4. Phase 1 — upstream audit and snapshot

`scripts/pstack/sync-upstream.sh` supports both a local checkout and a remote clone. The final snapshot was produced by a remote clone of `main`, then rebuilt and verified. `vendor/pstack-upstream/.sync.json` records the URL, source kind, ref, SHA, time, file count, skill count, and playbook count.

The full snapshot includes `.cursor-plugin/`, `agents/`, `assets/`, `automations/`, `docs/`, `skills/`, `plugin.json`, `LICENSE`, and `README.md`.

## 5. Phase 2 — mapping design

Key decisions:

1. **Keep official content, patch only runtime mechanics.** Principle text, playbook steps, rule numbering, and relative paths are preserved. Patches replace Cursor tool names, paths, model fields, and unsupported services.
2. **One orchestrator.** `poteto-runner` owns the playbook, the verbatim step list, and every spawn. Children deny `subagent`, matching OpenCode's default depth of one.
3. **Separate model seats for panels.** OpenCode binds a model to an agent, not to a call. Arena/Interrogate therefore keep independent agent IDs (`poteto-seat-*`, `poteto-review-seat-*`). All default to `inherit-parent`; a same-model run is labeled same-model.
4. **Collapse per-playbook code models.** Feature, refactoring, bug fix, perf, and hillclimb share `poteto-agent.model`. This loses Cursor's per-playbook granularity and is documented as partial.
5. **Native todos.** `experimental.todo: true` enables `todowrite`. The runner keeps a numbered fallback list if the tool is absent.
6. **No fake Cursor services.** Automations, Benny, Bugbot, Routines webhooks, cloud agents, Custom Modes, and `/loop` are not emulated.
7. **Do not overwrite user config.** The config merge only adds the skills source when missing. Existing keys, comments, and values are preserved.

## 6. Phase 3 — build

Generated artifacts:

```text
.opencode/pstack/skills/      60 skills, docs copied for relative links
.opencode/pstack/docs/        upstream guide
.opencode/pstack/agents/      upstream agent sources, reference only
.opencode/pstack/automations/ upstream Benny pack, reference only
.opencode/pstack/models.json  role-model record
.opencode/agents/             10 adapted agents
.opencode/commands/           35 commands
.opencode/opencode.jsonc      merged config
```

The build:

1. Deletes and recopies `.opencode/pstack/skills/` from the snapshot.
2. Applies 17 patches in sorted order. A failed patch aborts; nothing is silently dropped.
3. Copies docs, README, LICENSE, upstream agents, and automations for link/reference integrity.
4. Refreshes adapter-owned agents and commands. User-owned files without the generated marker are preserved. A real `model:` line is carried forward.
5. Merges the skills source into `.opencode/opencode.jsonc`.
6. Writes `adapter/pstack-opencode/manifest.json` with hashes.

## 7. Phase 4 — static verification

`scripts/pstack/verify-migration.sh` passed 31/31 checks:

- Upstream snapshot, commit, URL, skill and playbook counts.
- Generated skill count and ID match.
- Frontmatter name/description on every skill.
- 24 principle skills; every principle named in `poteto-mode` has a leaf.
- 22 playbooks; all named in the Playbooks section.
- No new broken relative links; docs links resolve.
- No Cursor runtime tokens left in generated skills.
- 10 agents with correct modes and descriptions.
- Runner allows only declared delegates; children deny nesting; review agents deny `edit`.
- 35 commands; required aliases present; every command targets a real agent and skill; no principle commands.
- JSONC config parses; skills source present; todo enabled.
- Manifest commit/count/hash agreement.

## 8. Phase 5 — runtime verification

Full records are in `docs/pstack-opencode/TEST-REPORT.md`. Highlights:

- Skill load by exact ID, `/poteto-mode` command selecting `poteto-runner`, 22 playbooks listed.
- `todowrite` works.
- `poteto-agent` delegation and two parallel children; parent read both results.
- Review seat has no edit tool; child agents have no subagent tool.
- `/setup-pstack` dry run and real write in a temporary project copy.
- Bug fix workflow fixed a failing fixture test and re-ran it.
- Investigation and Arena completed; Arena labeled same-model.
- Interrogate found `average([]) = NaN` with reproducible commands; project untouched.
- Missing `deslop` returned `UNAVAILABLE`; no substitution.
- Remote sync from GitHub and rebuild reproduced the same tree.

## 9. Known gaps and deviations

- **No Git branch.** The workspace was not a Git repository. Output isolation replaced a migration branch.
- **Per-playbook models collapsed.** One `poteto-agent.model` covers all code roles.
- **Panels are not multi-model by default.** Seats inherit the parent until `/setup-pstack` assigns distinct models.
- **No Cursor-only services.** Automations, Benny, Bugbot, Routines, cloud agents, Custom Modes, `/loop`, and `make-bot-ui` are marked not supported.
- **Transcript mining is partial.** `opencode session export` is supported; no per-worktree transcript file exists.
- **Worktree cleanup is partial.** `LAST_CHAT` is `-` unless `PSTACK_TRANSCRIPTS_DIR` is set.
- **GitHub PR paths are untested.** No authenticated remote PR was used; the CLI commands are unchanged upstream text.

## 10. Rebuild and rollback

```sh
scripts/pstack/sync-upstream.sh --ref main
scripts/pstack/build-opencode-skills.sh
scripts/pstack/verify-migration.sh
```

Rollback in a target project:

1. Remove `.opencode/pstack/`.
2. Remove `.opencode/agents/poteto-runner.md`, `poteto-agent.md`, `poteto-seat-*.md`, `poteto-review-seat-*.md`, `poteto-readonly.md`, `comment-sicko.md`.
3. Remove the Pstack command files listed in `manifest.json`.
4. Remove `.opencode/pstack/skills` from `skills` in `opencode.jsonc`; keep everything else.
5. Keep `vendor/pstack-upstream/` for audit.

Never edit generated skills in place. Edit a patch or an adapter source and rebuild.
