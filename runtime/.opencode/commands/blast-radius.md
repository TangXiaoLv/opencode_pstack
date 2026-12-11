---
# pstack-opencode:generated
description: "Find what a change could break somewhere else before it ships, beyond the diff, and prove the one fact it's safe because of by running real code instead of writing it up. Use for 'blast radius of X', 'what could this break', or reviewing a small diff you don't trust."
agent: poteto-runner
---

Load the OpenCode Skill with ID `blast-radius` using the `skill` tool. Read its complete instructions and every referenced file the selected workflow requires. Do not summarize or skip steps. If the skill cannot be loaded, stop and say why.

User task:
$ARGUMENTS
