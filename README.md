# Pstack for OpenCode

An OpenCode-native adaptation of the official Cursor Pstack (`pstack` 0.15.51, upstream commit `8b41f6814e682e6c9614ab8537724a0dc72bdc3a`).

This package is self-contained. Start OpenCode from this directory to try it, or copy its contents into a project root to install it there.

## Copyable slim runtime

For a project-ready version, use `runtime/.opencode`. It is 1.5 MB, has 60 skills, 10 agents, and 35 commands, and contains no development test corpus or guide images.

```sh
cp -R runtime/.opencode /path/to/your-project/
```

`runtime/` is directly committable. Paseo worktrees created from that commit get `.opencode` automatically. Rebuild it with:

```sh
scripts/pstack/build-runtime.sh
```

```text
.
├── .opencode/                  OpenCode runtime artifacts
│   ├── opencode.jsonc          merged config (skills source, experimental.todo)
│   ├── agents/                 poteto-runner + 9 subagents
│   ├── commands/               /poteto-mode, /poteto-help, /setup-pstack, skill aliases
│   └── pstack/
│       ├── skills/             generated adapted skills (60)
│       ├── docs/               upstream guide, copied for relative links
│       ├── models.json         role-model record written by /setup-pstack
│       └── README.md           upstream README copy
├── vendor/pstack-upstream/     untouched official pstack/ snapshot + .sync.json
├── adapter/pstack-opencode/    patches, manifest, mappings, agent sources
├── scripts/pstack/             sync, build, verify, diff
└── docs/pstack-opencode/       MIGRATION, COMPATIBILITY, INSTALL, TEST-REPORT
```

## Quick start

```sh
cd opencode
opencode
```

Then:

```text
/poteto-help which skill should I use to review this branch?
/poteto-mode fix the failing test in src/cart.ts. Repro first, then verify.
```

`/setup-pstack` asks for a budget and model choices, then writes `model:` lines on the role agents. No model is pinned by default; every role inherits the parent session model.

## Rebuild and verify

```sh
scripts/pstack/sync-upstream.sh --ref main
scripts/pstack/build-opencode-skills.sh
scripts/pstack/verify-migration.sh
scripts/pstack/diff-upstream.sh --stat
```

`sync-upstream.sh` records the resolved commit SHA in `vendor/pstack-upstream/.sync.json`. `build-opencode-skills.sh` regenerates the skills, replays every patch, refreshes adapter-owned agents and commands, and merges the skills source into the config. A failed patch aborts the build; it never silently drops an adaptation.

## Read next

- `docs/pstack-opencode/INSTALL.md` — install into a project, config merge, rollback.
- `docs/pstack-opencode/COMPATIBILITY.md` — Cursor to OpenCode mapping and gaps.
- `docs/pstack-opencode/MIGRATION.md` — audit, design decisions, rebuild model.
- `docs/pstack-opencode/TEST-REPORT.md` — runtime evidence and test results.
