#!/usr/bin/env bash
# Static verification of the generated OpenCode Pstack adapter.
# Checks upstream completeness, skill and playbook counts, relative links,
# Cursor leftovers, agent permissions, command targets, config, and manifest.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
node "$ROOT/scripts/pstack/lib/verify.mjs" "$ROOT"
