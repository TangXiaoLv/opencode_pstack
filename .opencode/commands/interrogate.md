---
# pstack-opencode:generated
description: "Use for \"interrogate\", \"adversarial review\", \"multi-model review\", \"challenge this\", \"stress test this code\", \"find blind spots\", or \"tear this apart\". Adversaries try to break a change or design, and only findings proven by a run survive."
agent: poteto-runner
---

Load the OpenCode Skill with ID `interrogate` using the `skill` tool. Read its complete instructions and every referenced file the selected workflow requires. Do not summarize or skip steps. If the skill cannot be loaded, stop and say why.

User task:
$ARGUMENTS
