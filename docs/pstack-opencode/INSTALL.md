# Install Pstack for OpenCode

Tested with OpenCode CLI `2.4.6` and background server `2.5.1` on macOS 26.6.2. Requires a project directory and OpenCode V2.

## Option A — run the package in place

```sh
cd /path/to/pstack_dapter/opencode
opencode
```

OpenCode reads `.opencode/opencode.jsonc`, `.opencode/agents/`, `.opencode/commands/`, and the skills source `.opencode/pstack/skills`. Start from this directory, not a subdirectory: the skills path is resolved from the active working directory.

## Option B — install into an existing project

Copy the runtime tree into the project root:

```sh
cp -R /path/to/pstack_dapter/opencode/.opencode /path/to/your-project/
```

Then start OpenCode from `/path/to/your-project`.

The runtime tree is self-contained: it includes the 60 skills, the upstream docs used by skill-relative links, agents, commands, and `models.json`. You do not need `vendor/`, `adapter/`, or `scripts/` to run it.

Keep the full package if you want to rebuild from upstream or verify the adapter.

## Merge the config

If the project already has `.opencode/opencode.jsonc`, do not replace it. Add the skills source:

```jsonc
{
  "skills": [".opencode/pstack/skills"]
}
```

If `skills` already exists, append the entry. Keep every existing key, model, provider, agent, command, plugin, MCP, and permission. The build script does this additively and preserves comments; this was tested with a config containing a custom model, other skills, a comment, and `experimental.todo: false`.

Native todos need:

```jsonc
{
  "experimental": {
    "todo": true
  }
}
```

The shipped config sets it. If your config already sets `todo: false`, it is left alone and the runner uses a numbered fallback list.

## First run

```text
/poteto-help which skill should I use to review this branch?
```

Then configure models:

```text
/setup-pstack
```

`/setup-pstack` runs `opencode models`, shows every role, and asks before writing. It writes `model:` lines on the role agents and records the choices in `.opencode/pstack/models.json`. With no assignment, every role inherits the parent session model.

Start work with:

```text
/poteto-mode fix the failing test in src/cart.ts. Repro first, then verify.
```

## Commands

Core entries:

- `/poteto-mode` — runs the workflow through `poteto-runner`.
- `/poteto-help` — routes a question to the right skill, playbook, or principle.
- `/setup-pstack` — model and budget configuration.

Every supported non-principle skill has an alias, including `/architect`, `/arena`, `/swarm`, `/interrogate`, `/how`, `/why`, `/teach`, `/tdd`, `/reflect`, `/correct`, `/no-prose`, `/sharpen`, `/in-your-own-words`, `/create-verification-skill`, and `/statechart`. Principle skills are internal and load by ID, not as commands. `make-bot-ui` is Cursor-only and has no command; its generated skill is a compatibility stub.

## Agents

| Agent | Mode | Purpose |
|---|---|---|
| `poteto-runner` | primary | The only workflow orchestrator |
| `poteto-agent` | subagent | Implementation, investigation, verification |
| `poteto-seat-1..3` | subagent | Arena candidates and Swarm model seats |
| `poteto-review-seat-1..3` | subagent | Read-only Arena judges and Interrogate reviewers |
| `poteto-readonly` | subagent | Read-only investigation |
| `comment-sicko` | subagent | Read-only comment review |

`poteto-runner` may launch only these IDs. Every child denies the `subagent` action. Review agents deny `edit`; they can run commands to prove findings but must not write to the project.

## Update from upstream

From the full package:

```sh
scripts/pstack/sync-upstream.sh --ref main
scripts/pstack/build-opencode-skills.sh
scripts/pstack/verify-migration.sh
```

`sync-upstream.sh` records the resolved commit SHA. `build-opencode-skills.sh` regenerates skills, applies every patch, and refuses to continue if a patch no longer applies. Do not edit `.opencode/pstack/skills/` by hand.

## Troubleshooting

### A skill is missing or hidden

All Pstack skills except `setup-pstack` set `disable-model-invocation: true`, matching upstream. They are hidden from the model's automatic list but remain loadable by exact ID with the `skill` tool, by `@skill-id`, or through a command. Check the directory name, which is the skill ID.

### `/poteto-mode` is not listed

Confirm `.opencode/commands/poteto-mode.md` exists and the project root is the working directory. OpenCode reloads commands when the file changes.

### An agent is not listed

Run `opencode debug agents` in the project root. Confirm `.opencode/agents/<id>.md` exists and has valid frontmatter with `description` and `mode`.

### Todos do not appear

Set `experimental.todo: true` in `.opencode/opencode.jsonc`. Without it, `todowrite` is unavailable and the runner keeps the list in the reply.

### `/setup-pstack` cannot find models

Run `opencode models` in the same project. If it returns nothing, paste the model IDs from OpenCode's model picker into the conversation. The skill must not invent a model or variant. `opencode models` may not report variants; in that case the skill omits the variant.

### A model line has no effect

Agent `model:` lines apply to new subagent sessions. Start a new session or reload the agent. A running child keeps its model.

### A high-impact command asks for approval

`poteto-runner` asks before force-push, `git reset --hard`, `rm -rf`, and PR merge commands. Read-only seats deny those commands. This is intentional; approve only when the action is intended.

### An existing command or agent was preserved

The build script only refreshes files carrying the `pstack-opencode:generated` marker. A same-named user file without the marker is left alone and reported as a conflict. Rename one of them if you want both.

### `interrogate` reports all seats on the same model

That is expected until `/setup-pstack` assigns distinct models. A same-model panel is not a multi-vendor review, and the skill says so.

## Uninstall

1. Remove `.opencode/pstack/`.
2. Remove the Pstack agents listed in `adapter/pstack-opencode/manifest.json`.
3. Remove the Pstack command files listed in the manifest.
4. Remove `.opencode/pstack/skills` from the `skills` array; keep the rest of the config.
5. Keep `vendor/pstack-upstream/` if you may reinstall or audit later.

Do not remove unrelated agents, commands, skills, or config keys.
