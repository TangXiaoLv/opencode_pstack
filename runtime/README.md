# Pstack for OpenCode — slim runtime

This is the copyable runtime. It contains everything OpenCode needs to run Pstack:

- 60 skills
- 10 agents
- 35 commands
- `opencode.jsonc` with the skills source and `experimental.todo`
- guide markdown for `poteto-help` links

It does not contain the adapter build scripts, the upstream vendor snapshot, or development test corpora.

## Install into a project

```sh
cp -R runtime/.opencode /path/to/your-project/
```

If the project already has `.opencode`, do not replace its config. Copy the Pstack directories and merge the config:

```sh
cd /path/to/your-project
cp -R /path/to/runtime/.opencode/pstack .opencode/
cp -R /path/to/runtime/.opencode/agents/*.md .opencode/agents/
cp -R /path/to/runtime/.opencode/commands/*.md .opencode/commands/
```

Then add the skills source to the existing `.opencode/opencode.jsonc`:

```jsonc
{
  "skills": [".opencode/pstack/skills"],
  "experimental": { "todo": true }
}
```

Keep existing keys. If `experimental.todo` is already `false`, keep it and use the runner's fallback checklist.

Start OpenCode from the project root:

```sh
cd /path/to/your-project
opencode
```

Add long-running state to the project `.gitignore`:

```gitignore
.pstack/state/
```

## Use

```text
/poteto-help which skill should I use for this task?
/setup-pstack
/poteto-mode <task>
```

In Paseo, create an OpenCode agent and select the `poteto-runner` mode. Because `.opencode` is committed, new Paseo worktrees get it from Git without `.worktreeinclude`.

## What was trimmed

- `statechart/scripts/test/` — the skill's own development test corpus. The `statechart` runtime scripts are intact.
- `*.test.ts` and `*test-helper.ts` under skills — script development tests, including the `watch-pr` tests.
- `statechart/scripts/package.json` test script and `fast-check` devDependency.
- `docs/guide/images/` — guide text remains; image links in guide pages may not resolve.

The complete upstream snapshot remains in the adapter package at `vendor/pstack-upstream/`.

## Verify

```sh
find .opencode/pstack/skills -name SKILL.md | wc -l   # 60
find .opencode/agents -name '*.md' | wc -l             # 10
find .opencode/commands -name '*.md' | wc -l           # 35
opencode debug agents | grep poteto
```

## License

The upstream Pstack license is included at `.opencode/pstack/LICENSE`.
