#!/usr/bin/env bash
# Build a slim, directly committable OpenCode runtime for Pstack.
#
# Output: runtime/.opencode
#
# The full adapter package keeps vendor/pstack-upstream for audit. This runtime
# is what a project copies into its repository.
#
# Usage:
#   scripts/pstack/build-runtime.sh [--no-build]
#
#   --no-build   Reuse the current .opencode instead of rebuilding from vendor.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DEST="$ROOT/runtime"
FULL="$ROOT/.opencode"

if [ "${1:-}" != "--no-build" ]; then
  "$ROOT/scripts/pstack/build-opencode-skills.sh"
fi

[ -d "$FULL/pstack/skills" ] || {
  echo "error: .opencode/pstack/skills missing; run build-opencode-skills.sh first" >&2
  exit 1
}

echo "==> Copying the full runtime"
rm -rf "$DEST/.opencode"
mkdir -p "$DEST"
cp -R "$FULL" "$DEST/.opencode"

echo "==> Removing statechart development test corpus"
rm -rf "$DEST/.opencode/pstack/skills/statechart/scripts/test"

echo "==> Removing script test files"
find "$DEST/.opencode/pstack/skills" -type f \( -name '*.test.ts' -o -name '*test-helper.ts' \) -delete
find "$DEST/.opencode/pstack/skills" -type d -empty -delete

echo "==> Trimming statechart package metadata"
node - "$DEST/.opencode/pstack/skills/statechart/scripts/package.json" <<'NODE'
const fs = require("node:fs");
const p = process.argv[2];
const data = JSON.parse(fs.readFileSync(p, "utf8"));
if (data.scripts) {
  delete data.scripts.test;
  if (Object.keys(data.scripts).length === 0) delete data.scripts;
}
delete data.devDependencies;
fs.writeFileSync(p, JSON.stringify(data, null, 2) + "\n");
NODE

echo "==> Removing guide images"
rm -rf "$DEST/.opencode/pstack/docs/guide/images"

echo "==> Marking the upstream README as reference"
PSTACK_README="$DEST/.opencode/pstack/README.md"
if [ -f "$PSTACK_README" ]; then
  TMP_README="$(mktemp)"
  {
    printf '%s\n\n' '> OpenCode adaptation. The upstream Pstack README below describes Cursor installation. For OpenCode, copy `.opencode` into a project and use `/poteto-mode` or select the `poteto-runner` mode. See `runtime/README.md` in the adapter package.'
    cat "$PSTACK_README"
  } > "$TMP_README"
  mv "$TMP_README" "$PSTACK_README"
fi

echo "==> Removing local noise"
find "$DEST" -name '.DS_Store' -delete
find "$DEST" -type f \( -name '*.log' -o -name '*.tmp' \) -delete
find "$DEST" -type d -name node_modules -prune -exec rm -rf {} + 2>/dev/null || true

echo "==> Writing runtime README and manifest"
node - "$ROOT" "$DEST" <<'NODE'
const fs = require("node:fs");
const path = require("node:path");
const root = process.argv[2];
const dest = process.argv[3];
const fullManifest = JSON.parse(fs.readFileSync(path.join(root, "adapter", "pstack-opencode", "manifest.json"), "utf8"));
const base = path.join(dest, ".opencode");

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.isFile()) out.push(p);
  }
  return out;
}
function countFiles(dir, pred) {
  if (!fs.existsSync(dir)) return 0;
  return walk(dir).filter(pred).length;
}
const files = walk(base);
const bytes = files.reduce((sum, p) => sum + fs.statSync(p).size, 0);
const skills = countFiles(path.join(base, "pstack", "skills"), (p) => path.basename(p) === "SKILL.md");
const agents = countFiles(path.join(base, "agents"), (p) => p.endsWith(".md"));
const commands = countFiles(path.join(base, "commands"), (p) => p.endsWith(".md"));

const manifest = {
  name: "pstack-opencode-runtime",
  adapter_version: fullManifest.adapter_version,
  generated_at: new Date().toISOString(),
  upstream: fullManifest.upstream,
  counts: { files: files.length, bytes, skills, agents, commands },
  install: "cp -R runtime/.opencode /path/to/project/",
  requires: {
    opencode: "2.0.10 or later",
    experimental_todo: true,
  },
  trimmed: [
    "statechart/scripts/test/ (development test corpus)",
    "*.test.ts and *test-helper.ts under skills",
    "statechart/scripts/package.json test script and fast-check devDependency",
    "docs/guide/images/ (guide text kept)",
    ".DS_Store, logs, node_modules",
  ],
  kept_for_completeness: [
    "all 60 SKILL.md files and runtime scripts",
    "all 10 agents and 35 commands",
    "docs/guide markdown for poteto-help links",
    "pstack/agents and pstack/automations reference copies for docs links",
    "pstack/README.md and LICENSE",
  ],
  full_snapshot: "vendor/pstack-upstream/ in the adapter package",
};
fs.writeFileSync(path.join(dest, "runtime-manifest.json"), JSON.stringify(manifest, null, 2) + "\n");

const readme = `# Pstack for OpenCode — slim runtime

This is the copyable runtime. It contains everything OpenCode needs to run Pstack:

- 60 skills
- 10 agents
- 35 commands
- \`opencode.jsonc\` with the skills source and \`experimental.todo\`
- guide markdown for \`poteto-help\` links

It does not contain the adapter build scripts, the upstream vendor snapshot, or development test corpora.

## Install into a project

\`\`\`sh
cp -R runtime/.opencode /path/to/your-project/
\`\`\`

If the project already has \`.opencode\`, do not replace its config. Copy the Pstack directories and merge the config:

\`\`\`sh
cd /path/to/your-project
cp -R /path/to/runtime/.opencode/pstack .opencode/
cp -R /path/to/runtime/.opencode/agents/*.md .opencode/agents/
cp -R /path/to/runtime/.opencode/commands/*.md .opencode/commands/
\`\`\`

Then add the skills source to the existing \`.opencode/opencode.jsonc\`:

\`\`\`jsonc
{
  "skills": [".opencode/pstack/skills"],
  "experimental": { "todo": true }
}
\`\`\`

Keep existing keys. If \`experimental.todo\` is already \`false\`, keep it and use the runner's fallback checklist.

Start OpenCode from the project root:

\`\`\`sh
cd /path/to/your-project
opencode
\`\`\`

Add long-running state to the project \`.gitignore\`:

\`\`\`gitignore
.pstack/state/
\`\`\`

## Use

\`\`\`text
/poteto-help which skill should I use for this task?
/setup-pstack
/poteto-mode <task>
\`\`\`

In Paseo, create an OpenCode agent and select the \`poteto-runner\` mode. Because \`.opencode\` is committed, new Paseo worktrees get it from Git without \`.worktreeinclude\`.

## What was trimmed

- \`statechart/scripts/test/\` — the skill's own development test corpus. The \`statechart\` runtime scripts are intact.
- \`*.test.ts\` and \`*test-helper.ts\` under skills — script development tests, including the \`watch-pr\` tests.
- \`statechart/scripts/package.json\` test script and \`fast-check\` devDependency.
- \`docs/guide/images/\` — guide text remains; image links in guide pages may not resolve.

The complete upstream snapshot remains in the adapter package at \`vendor/pstack-upstream/\`.

## Verify

\`\`\`sh
find .opencode/pstack/skills -name SKILL.md | wc -l   # 60
find .opencode/agents -name '*.md' | wc -l             # 10
find .opencode/commands -name '*.md' | wc -l           # 35
opencode debug agents | grep poteto
\`\`\`

## License

The upstream Pstack license is included at \`.opencode/pstack/LICENSE\`.
`;
fs.writeFileSync(path.join(dest, "README.md"), readme);

console.log(JSON.stringify({
  dest,
  files: files.length,
  bytes,
  skills,
  agents,
  commands,
}, null, 2));
NODE

echo
echo "Runtime ready: $DEST"
du -sh "$DEST"
echo "Copy with: cp -R \"$DEST/.opencode\" /path/to/project/"
