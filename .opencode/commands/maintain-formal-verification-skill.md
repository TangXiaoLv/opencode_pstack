---
# pstack-opencode:generated
description: "Bring a project's formal verification back in line with the code after the code changes: find the commits that touched verified code, update the model, harness, or properties to describe the code as it is now, rerun, and say whether each failure is drift in the verification or a bug in the code. Use for /maintain-formal-verification-skill, \"is the model still true to the code\", or after merges and refactors that touched verified code without rechecking it."
agent: poteto-runner
---

Load the OpenCode Skill with ID `maintain-formal-verification-skill` using the `skill` tool. Read its complete instructions and every referenced file the selected workflow requires. Do not summarize or skip steps. If the skill cannot be loaded, stop and say why.

User task:
$ARGUMENTS
