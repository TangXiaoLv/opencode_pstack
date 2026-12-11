#!/usr/bin/env bash
# Show the difference between the upstream snapshot and the generated skills.
# Usage: diff-upstream.sh [--stat]
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
VENDOR="$ROOT/vendor/pstack-upstream/skills"
GEN="$ROOT/.opencode/pstack/skills"

[ -d "$VENDOR" ] || { echo "error: vendor snapshot missing" >&2; exit 1; }
[ -d "$GEN" ] || { echo "error: generated skills missing; run build-opencode-skills.sh" >&2; exit 1; }

if [ "${1:-}" = "--stat" ]; then
  diff -rq "$VENDOR" "$GEN" | sed "s#$VENDOR#upstream#; s#$GEN#opencode#"
  exit 0
fi

diff -ru "$VENDOR" "$GEN" || true
