---
name: swarm
description: "Fan out N parallel workers, drain them, and return one report. Use for /swarm, 'swarm this', or parallel coverage, races, gauntlets, and exploration."
disable-model-invocation: true
---

# Swarm

## Start

Open the todo tool (`todowrite`) with one entry per phase before launching anything. When no todo tool is available, keep the same list in the reply and update it at each phase.

1. Frame
2. Fan out
3. Aggregate
4. Report

## Phase A: Frame

1. State the done predicate and the artifact or report the swarm must return.
2. Choose the shape. Partition into slices, race N workers on identical briefs, or mix both. For a race or mixed shape, declare `first pass`, `rank all`, or `best-of` before spawning.
3. Pick the worker role from the `swarm workers` role. A single-model fan-out uses `poteto-agent`. A model race uses `poteto-seat-1`, `poteto-seat-2`, and `poteto-seat-3`, one arm per seat. Each agent's model comes from its `.opencode/agents/<id>.md` file; an unset `model:` inherits the parent model. For a model race, name each arm's model up front. If a model is rejected, use the default and say so. Pick each subagent's reasoning level for the job, per the Subagents section of the **poteto-mode** skill.
4. Give each worker its own writable output when it writes. When workers verify or measure commits, each brief names the exact SHAs. A measurement brief also names the method (sample count, what one sample is, order). The worker records both in its result.

## Phase B: Fan out

Spawn all N workers in one message with the `subagent` tool and the agent ID chosen in step 3. OpenCode runs subagents in the background automatically and has no per-call model parameter. Use a local git worktree when a worker needs an isolated checkout; there is no cloud environment.

When a worker must start from a non-default pushed branch, create a worktree at that branch and put its path in the brief. Do not claim a cloud base branch.

Every brief stands alone. Include the goal, scope, exact slice or race arm, how to verify, and what to report. Reports use `PASS`, `ISSUES`, or `BLOCKED` with evidence. A worker that can prove a defect reports `ISSUES` and lists every issue it can prove, not only the first.

If a worker drops out, proceed with N-1 and note it.

## Phase C: Aggregate

Read the terminal results. Drop a result that does not record the SHAs and method its brief names, and respawn that worker once. After a second miss, record a gap. A gap does not count as a pass. For coverage, every required slice needs a result. For a race, apply the selection rule declared up front. Use first pass, rank all, or best-of. Do not paste raw worker dumps.

## Phase D: Report

Return one consolidated in-chat report with a result table, issue one-liners, gaps or dropouts, and the race rule when used.
