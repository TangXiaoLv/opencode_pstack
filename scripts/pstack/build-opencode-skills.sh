#!/usr/bin/env bash
# Rebuild the OpenCode Pstack artifacts from vendor/pstack-upstream.
#
#   1. Copy the upstream skills directory to .opencode/pstack/skills.
#   2. Apply every adapter patch in sorted order. A failed patch aborts the build.
#   3. Copy the upstream docs so skill-relative links keep resolving.
#   4. Install adapter agents and generated commands, preserving user-owned files.
#   5. Merge the skills source into .opencode/opencode.jsonc without replacing it.
#   6. Write adapter/pstack-opencode/manifest.json.
#
# Generated skills are disposable. Never edit them in place; edit a patch or the
# adapter sources instead.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
VENDOR="$ROOT/vendor/pstack-upstream"
PATCHES="$ROOT/adapter/pstack-opencode/patches"
SKILLS="$ROOT/.opencode/pstack/skills"
DOCS="$ROOT/.opencode/pstack/docs"

[ -d "$VENDOR/skills" ] || {
  echo "error: vendor snapshot missing. Run scripts/pstack/sync-upstream.sh first." >&2
  exit 1
}

echo "==> Rebuilding skills from vendor snapshot"
rm -rf "$SKILLS"
mkdir -p "$SKILLS"
cp -R "$VENDOR/skills/." "$SKILLS/"

if [ -d "$PATCHES" ]; then
  shopt -s nullglob
  for patch in "$PATCHES"/*.patch; do
    name="$(basename "$patch")"
    echo "==> Applying $name"
    if ! (cd "$SKILLS" && git apply -p1 --whitespace=nowarn "$patch"); then
      echo "error: patch failed to apply: $name" >&2
      echo "The generated tree is incomplete. Fix the patch against the new upstream." >&2
      exit 1
    fi
  done
  shopt -u nullglob
else
  echo "warn: no patches directory; generating an unadapted copy" >&2
fi

echo "==> Copying upstream docs and README for relative links"
rm -rf "$DOCS"
mkdir -p "$(dirname "$DOCS")"
cp -R "$VENDOR/docs" "$DOCS"
cp "$VENDOR/README.md" "$ROOT/.opencode/pstack/README.md"
if [ -f "$VENDOR/LICENSE" ]; then cp "$VENDOR/LICENSE" "$ROOT/.opencode/pstack/LICENSE"; fi
# Reference copies keep upstream docs' relative links working. They are not
# registered as skills; the adapted agents live in .opencode/agents/.
rm -rf "$ROOT/.opencode/pstack/agents" "$ROOT/.opencode/pstack/automations"
cp -R "$VENDOR/agents" "$ROOT/.opencode/pstack/agents"
cp -R "$VENDOR/automations" "$ROOT/.opencode/pstack/automations"

echo "==> Installing agents, commands, and config"
node "$ROOT/scripts/pstack/lib/install-adapter.mjs" "$ROOT"

echo "==> Writing manifest"
node "$ROOT/scripts/pstack/lib/write-manifest.mjs" "$ROOT"

echo
echo "Build complete: $SKILLS"
echo "Verify with: scripts/pstack/verify-migration.sh"
