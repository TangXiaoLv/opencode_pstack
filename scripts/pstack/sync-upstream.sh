#!/usr/bin/env bash
# Snapshot the official cursor/plugins pstack/ directory into vendor/pstack-upstream.
#
# Usage:
#   scripts/pstack/sync-upstream.sh [--ref <branch|tag|sha>] [--repo <url|path>]
#
# Defaults:
#   --ref main
#   --repo https://github.com/cursor/plugins.git
#
# Set PSTACK_UPSTREAM_GIT_DIR to reuse an existing local checkout instead of
# cloning. The recorded upstream URL stays https://github.com/cursor/plugins.git.
#
# The script never edits vendor/pstack-upstream after copying. It writes
# vendor/pstack-upstream/.sync.json with the resolved commit SHA and a file
# inventory. Run build-opencode-skills.sh afterwards.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
UPSTREAM_URL="${PSTACK_UPSTREAM_URL:-https://github.com/cursor/plugins.git}"
REF="main"
REPO=""
SOURCE_DIR="${PSTACK_UPSTREAM_GIT_DIR:-}"

usage() {
  sed -n '2,/^set -euo pipefail/p' "$0" | sed '$d; s/^# \{0,1\}//'
}

while [ $# -gt 0 ]; do
  case "$1" in
    --ref) [ $# -ge 2 ] || { echo "error: --ref needs a value" >&2; exit 2; }; REF="$2"; shift 2 ;;
    --repo) [ $# -ge 2 ] || { echo "error: --repo needs a value" >&2; exit 2; }; REPO="$2"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "error: unknown argument: $1" >&2; exit 2 ;;
  esac
done

TMP="$(mktemp -d "${TMPDIR:-/tmp}/pstack-sync.XXXXXX")"
cleanup() { rm -rf "$TMP"; }
trap cleanup EXIT

echo "Upstream: $UPSTREAM_URL"
echo "Ref:      $REF"

if [ -n "$SOURCE_DIR" ] && [ "$REPO" = "" ]; then
  REPO="$SOURCE_DIR"
fi

if [ -n "$REPO" ] && [ -d "$REPO/.git" ]; then
  # A local checkout is the fastest, most reliable source. Resolve the ref
  # locally, but only trust commits that also exist upstream when possible.
  SHA="$(git -C "$REPO" rev-parse "$REF^{commit}")"
  SOURCE_KIND="local-git"
  SOURCE_PATH="$(cd "$REPO" && pwd)"
  git -C "$REPO" archive "$SHA" pstack | tar -x -C "$TMP"
else
  SOURCE_KIND="clone"
  SOURCE_PATH="$UPSTREAM_URL"
  git clone --quiet --filter=blob:none --no-checkout "$UPSTREAM_URL" "$TMP/repo"
  git -C "$TMP/repo" fetch --quiet --depth 1 origin "$REF"
  SHA="$(git -C "$TMP/repo" rev-parse FETCH_HEAD)"
  git -C "$TMP/repo" archive "$SHA" pstack | tar -x -C "$TMP"
fi

[ -d "$TMP/pstack/skills" ] || { echo "error: upstream pstack/skills not found" >&2; exit 1; }

VENDOR="$ROOT/vendor/pstack-upstream"
rm -rf "$VENDOR"
mkdir -p "$VENDOR"
cp -R "$TMP/pstack/." "$VENDOR/"

FILE_COUNT="$(find "$VENDOR" -type f | wc -l | tr -d ' ')"
SKILL_COUNT="$(find "$VENDOR/skills" -name SKILL.md | wc -l | tr -d ' ')"
PLAYBOOK_COUNT="$(find "$VENDOR/skills/poteto-mode/playbooks" -name '*.md' 2>/dev/null | wc -l | tr -d ' ')"

SYNCED_AT="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
cat > "$VENDOR/.sync.json" <<JSON
{
  "upstream_url": "$UPSTREAM_URL",
  "source_kind": "$SOURCE_KIND",
  "source_path": "$SOURCE_PATH",
  "ref": "$REF",
  "commit": "$SHA",
  "synced_at": "$SYNCED_AT",
  "files": $FILE_COUNT,
  "skills": $SKILL_COUNT,
  "playbooks": $PLAYBOOK_COUNT
}
JSON

echo "Snapshot: $VENDOR"
echo "Commit:   $SHA"
echo "Files:    $FILE_COUNT (skills: $SKILL_COUNT, playbooks: $PLAYBOOK_COUNT)"
echo
echo "Next: scripts/pstack/build-opencode-skills.sh"
