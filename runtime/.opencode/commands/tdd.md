---
# pstack-opencode:generated
description: "Use only when the user explicitly asks for TDD, a failing test, or a regression test, OR when the bug has an obvious cheap local test target. Skip when the test path is unclear, expensive, integration-heavy, or not requested."
agent: poteto-runner
---

Load the OpenCode Skill with ID `tdd` using the `skill` tool. Read its complete instructions and every referenced file the selected workflow requires. Do not summarize or skip steps. If the skill cannot be loaded, stop and say why.

User task:
$ARGUMENTS
