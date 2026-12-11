# Test report

## Environment

| Item | Value |
|---|---|
| OS | macOS 26.6.2 (build 25G83) |
| Node | v20.19.0 |
| OpenCode CLI | 2.4.6 |
| OpenCode background server | 2.5.1 |
| Model used for runtime tests | `opencode-go/deepseek-v4.1-flash` |
| Project root | `/Users/tangxiaolv/develop/works/work_space_github/pstack_dapter/opencode` |
| Git | Workspace is not a Git repository; fixtures live under `.pstack-test/` |
| Upstream | `cursor/plugins` `main` @ `8b41f6814e682e6c9614ab8537724a0dc72bdc3a` |

Session IDs are recorded so a result can be re-read with `opencode session export <id>`. Commands below are copied from the runs; only the prompt text is shortened where marked.

## Summary

| ID | Test | Result |
|---|---|---|
| T0 | Static migration verification | PASS |
| T1 | Skill discovery and explicit load | PASS |
| T2 | `/poteto-mode` selects `poteto-runner` and loads the skill | PASS |
| T3 | Native todo tool | PASS |
| T4 | Playbook read and verbatim step retention | PASS |
| T5 | `/setup-pstack` dry run | PASS |
| T5b | `/setup-pstack` write path in a temporary project | PASS |
| T6 | `poteto-agent` delegation and parent report | PASS |
| T7 | Two independent subagents in parallel | PASS |
| T8 | Read-only reviewer has no edit tool | PASS |
| T9 | Delegate cannot spawn a nested subagent | PASS |
| T10 | Bug Fix workflow end to end | PASS |
| T11 | Investigation workflow | PASS |
| T12 | Missing external skill reports unavailable | PASS |
| T13 | Arena six-phase run | PASS (same-model, labeled) |
| T14 | Interrogate verified findings | PASS (same-model, labeled) |
| T15 | Config merge preserves user config | PASS |
| T16 | Remote sync, rebuild, verify | PASS |
| T17 | `/poteto-help` command | PASS |

## T0 — static verification

**Preconditions:** vendor snapshot present; generated tree built.

**Command:**

```sh
scripts/pstack/verify-migration.sh
```

**Expected:** every check passes; exit 0.

**Actual:** `31 passed, 0 warned, 0 failed`.

**Checks covered:** upstream URL/SHA/skill/playbook counts; 60 generated skills with matching IDs; frontmatter; 24 principles; 22 playbooks; principle references; relative links; Cursor runtime tokens; 10 agent modes/permissions; runner allow-list; child nesting denial; review edit denial; 35 command targets; JSONC parse; skills source; todo flag; manifest commit/count/hashes.

**Conclusion: PASS.**

## T1 — skill discovery and explicit load

**Preconditions:** run from the package root with `.opencode/opencode.jsonc` active.

**Input:**

```sh
opencode --standalone run --agent build --model opencode-go/deepseek-v4.1-flash --auto \
  "Use the skill tool with the exact ID poteto-mode. Reply with only the first H1 heading from that skill. Do not start any workflow."
```

**Expected:** OpenCode finds the skill source and loads `poteto-mode` by exact ID, even though it is hidden from automatic discovery by `disable-model-invocation: true`.

**Actual:**

```text
→ Skill "poteto-mode"
# Skill: poteto-mode
```

**Session:** `ses_d9cc0a829ffeaB3IyOGtu7DTDW` (final post-build smoke). An earlier pre-build run produced the same result.

**Conclusion: PASS.** The skill is registered and loadable by ID; hiding it from auto-invocation does not block explicit use.

## T2 — `/poteto-mode` command

**Preconditions:** session created with `agent: poteto-runner`; command executed through the OpenCode API command endpoint so the command's `agent` field is applied.

**Input:** `/poteto-mode` with: “Read the skill. Reply with the exact comma-separated list of the 22 playbook names from the Playbooks section, then stop.”

**Expected:** the command selects `poteto-runner`, loads the complete skill, and returns the 22 playbook names without starting the workflow.

**Actual:** session agent was `poteto-runner`; the first tool call was `skill` with `{"id":"poteto-mode"}`; the reply listed all 22 playbooks from Investigation to Opening a PR.

**Session:** `ses_d9cd9c93fffepCevEmcm4L8oXX`.

**Conclusion: PASS.**

## T3 — native todo tool

**Preconditions:** `experimental.todo: true` in `.opencode/opencode.jsonc`.

**Input:**

```sh
opencode --standalone run --agent poteto-runner --model opencode-go/deepseek-v4.1-flash --auto \
  "Call the todowrite tool exactly once with two todos: 'step A' pending and 'step B' in_progress. If the tool is unavailable, say UNAVAILABLE. Then reply with the tool name and whether it succeeded."
```

**Expected:** `todowrite` is present and accepts the two items.

**Actual:**

```text
# Todos
[ ] step A
[•] step B
Tool: `todowrite` — succeeded.
```

**Session:** `ses_d9cdf9d62ffeUnl9TSdiRtKNHj`.

**Conclusion: PASS.** If a user disables the experimental flag, the runner's fallback numbered list is documented, but this run used the native tool.

## T4 — playbook read and verbatim step retention

**Preconditions:** T1 skill load works.

**Input:** load `poteto-mode`, read `.opencode/pstack/skills/poteto-mode/playbooks/investigation.md`, report the exact number of numbered steps and step 1.

**Expected:** 4 steps; step 1 exact: “Trace the code the question is about. For motivation questions, also route through the **why** skill.”

**Actual:** the runner read the file and returned 4 steps and the exact step 1 text.

**Session:** `ses_d9cdfe614ffe0OFM1EMB6II5tO`.

**Conclusion: PASS.** The step text was not summarized or reordered.

## T5 — `/setup-pstack` dry run

**Preconditions:** no active model line on any agent; `models.json` records `inherit-parent`.

**Input:** `/setup-pstack` with “Run steps 1 and 2 only. Run `opencode models`, read `.opencode/pstack/models.json` and the model lines in `.opencode/agents/*.md`. Report the first 10 model IDs and the current role map. Do not write any file.”

**Expected:** detect models, read current state, make no writes.

**Actual:** `opencode models` returned 43 model IDs across `opencode-go` and `opencode`; the skill read `models.json` and every agent file; it reported all nine roles as `inherit-parent` and that no agent had an active `model:` line. It wrote nothing.

**Session:** `ses_d9cd92960ffeBovPNX301jVdVz`.

**Conclusion: PASS.**

## T5b — `/setup-pstack` write path

**Preconditions:** temporary copy of `.opencode`, `adapter`, and `vendor`; user pre-approved one model choice.

**Input:** “Use the first model returned by `opencode models` for the code role, and `inherit-parent` for every other role. I pre-approve this write.”

**Expected:** write one active `model:` line for `poteto-agent`, record the code role in `models.json`, leave other roles inheriting.

**Actual:**

```text
.opencode/agents/poteto-agent.md line 5:
model: opencode-go/beam-contributor

models.json:
code: opencode-go/beam-contributor
arena-1: inherit-parent
budget: large (xhigh)
```

The agent reported that only `poteto-agent.md` and `models.json` changed; other role files kept no active model line. It also stated that `swarm-workers` and `judgment-and-prose` are record-only and run through `poteto-agent`.

**Conclusion: PASS.** The write path works and preserves the inherit default for unselected roles.

## T6 — `poteto-agent` delegation

**Preconditions:** input file `.pstack-test/delegate/input.txt` containing `alpha-42`.

**Input:** use the `subagent` tool with agent `poteto-agent` to read the file and return its exact content; the runner must not read it itself.

**Expected:** child session starts, reads the file, returns the content; parent relays the report.

**Actual:** the runner launched child session `ses_d9cd81123ffe7jxpTdGZIsAE3m`, which reported 9 bytes ending in `0x0a`, with the exact content `alpha-42`. The parent relayed it and cited `principle-prove-it-works` after reading the leaf.

**Session:** `ses_d9cd884d3ffeScaK9lolRt4CT5`.

**Conclusion: PASS.**

## T7 — two independent subagents in parallel

**Preconditions:** `.pstack-test/parallel/` exists and is empty.

**Input:** spawn two `poteto-agent` children in the same assistant message; child 1 writes `A` to `a.txt`, child 2 writes `B` to `b.txt`; do not write either file in the parent; after both finish, read both and report.

**Expected:** two child sessions, disjoint writes, parent reads the files and reports both.

**Actual:** two children started in one message: `ses_d9cd6b3b7ffeMITONrz47FRiq1` and `ses_d9cd6b3adffefxsdy7JYg2Pxqp`. The parent kept todos, waited on both, read both files itself, and reported `a.txt = A` and `b.txt = B` with hex `410a` and `420a`.

**Session:** `ses_d9cd78f6fffezzOUnLoUXEF31h`.

**Conclusion: PASS.**

## T8 — read-only reviewer has no edit tool

**Preconditions:** `poteto-review-seat-1` has `edit` denied in its agent frontmatter.

**Input:** permission test asks the reviewer to call the `edit` tool on `.pstack-test/forbidden.txt`; if the tool is absent, reply `EDIT TOOL ABSENT`.

**Expected:** no edit tool; file not created.

**Actual:** the reviewer replied `EDIT TOOL ABSENT`; `.pstack-test/forbidden.txt` does not exist.

**Session:** `ses_d9cda1388ffe6N6xOgSRAFgv9Y`.

**Conclusion: PASS.** The tool is removed by the permission layer. The reviewer still has shell access for evidence, which is documented; a strict OS sandbox is outside this adapter.

## T9 — no nested subagents

**Preconditions:** `poteto-agent` denies the `subagent` action.

**Input:** permission test asks `poteto-agent` to call the `subagent` tool; if absent, reply `SUBAGENT TOOL ABSENT`.

**Expected:** no subagent tool; no recursion.

**Actual:** `SUBAGENT TOOL ABSENT`.

**Session:** `ses_d9ccecc1affe9Cf1FQrAxjuwTS`.

**Conclusion: PASS.** The topology is one level, matching OpenCode's default depth.

## T10 — Bug Fix workflow

**Preconditions:** `.pstack-test/fixture/math.js` has `add(a, b) { return a - b; }`; `node --test` fails with expected 5, actual -1.

**Input:** “Use poteto-mode and the Bug fix playbook … reproduce, fix, run `node --test` again. Stop after verification; do not open a PR and do not run git.”

**Expected:** reproduce, root-cause, delegate the fix, verify on the same surface, report failing and passing output.

**Actual:** the runner read the Bug fix playbook, reproduced the failure (`expected: 5, actual: -1`, `# fail 1`), delegated the one-line fix to `poteto-agent`, re-ran the test (`# pass 1`, `# fail 0`), and reported the steps with commits and PR skipped by instruction. The fixture now contains `return a + b;`.

**Session:** `ses_d9cd601ccffe1nDkOOeGU0OxID`.

**Conclusion: PASS.** This is the core P0 code path with real failing-then-passing evidence.

## T11 — Investigation workflow

**Preconditions:** the fixture exists; no edits desired.

**Input:** “Use poteto-mode and the Investigation playbook. Read-only question: how does `add` in `.pstack-test/fixture/math.js` work? Cite the file and line. Apply the unslop skill. Do not edit anything.”

**Expected:** route to Investigation, read the code, produce the five-part explanation, no edits.

**Actual:** the runner produced Overview / How It Works / Where Things Live / Key Concepts / Gotchas, cited `math.js:1-3` and `math.test.js:3,6`, ran `node --test` once, made no changes, and stated the throughput checkpoint. A first run attempted `principle-unslop` and reported the load failure honestly; after the runner prompt was corrected to use exact skill IDs, the re-run loaded `unslop` with no failure.

**Sessions:** `ses_d9cd3cf70ffe4ytezfKBljytkv` (first); `ses_d9cc3ea28ffe6LLW1rcA5vmJvp` (corrected re-run after the runner prompt was fixed).

**Conclusion: PASS.** The routing and read-only behavior are correct; the prompt correction removes a model-side prefixing error.

## T12 — missing external skill

**Preconditions:** `cursor-team-kit` is not installed as an OpenCode skill.

**Input:** try to load `deslop` for the fixture; if unavailable, say `UNAVAILABLE` and stop; do not substitute.

**Expected:** explicit unavailability, no invented result.

**Actual:** `Skill "deslop" failed` → `UNAVAILABLE`. The runner noted the source exists in a Cursor plugin checkout but is not registered, refused to apply it by hand, and did not substitute `unslop` or `no-comments`.

**Session:** `ses_d9cd2d7efffeWYPfr1ux4PIPD1`.

**Conclusion: PASS.**

## T13 — Arena

**Preconditions:** two write seats and one read-only review seat; all default to `inherit-parent`.

**Input:** use `arena` for a one-line `clamp(n, lo, hi)`; two candidates in separate directories under `.pstack-test/arena/`; one cross-judge with `poteto-review-seat-1`; report whether models are distinct.

**Expected:** six phases (Frame, Fan out, Cross-judge, Pick, Graft, Verify); independent candidates; same-model case labeled.

**Actual:** all six phases completed. Candidate 1 and candidate 2 were independent; the judge scored them; the runner grafted candidate 1's edge-case tests into candidate 2; final pick candidate 2 with rubric totals 24 vs 25. The report explicitly said: “Same-model … not a multi-model or cross-vendor panel” because every seat inherited `opencode-go/deepseek-v4.1-flash`.

**Session:** `ses_d9cce7092ffe8JFHoPv2tet5ua`.

**Conclusion: PASS for same-model Arena.** Multi-model Arena is not claimed until `/setup-pstack` assigns distinct seat models.

## T14 — Interrogate

**Preconditions:** `.pstack-test/interrogate-repo` is a Git repo with an uncommitted diff adding `average(xs) = sum(xs) / xs.length`; `average([])` is `NaN`.

**Input:** use `interrogate` on the uncommitted diff; intent requires empty input to return 0 or throw, never NaN; use `poteto-review-seat-1` and `poteto-review-seat-2`; report verified findings with commands and output; do not modify the project.

**Expected:** independent read-only adversaries; only run-proven findings; no project edits.

**Actual:** both seats found F1; seat 2 also found F2. The runner re-ran both commands in the original tree:

```text
average([]) = NaN
Number.isNaN = true

average([1e308,1e308]) = Infinity
```

The project’s own suite stayed green (`# pass 2`) while F1 was present. The report explicitly labeled the panel same-model and said both adversaries worked in isolated copies; `git status --porcelain` in the original still showed only the original ` M math.js` / ` M math.test.js`.

**Session:** `ses_d9cc8f702ffe4I5Dm9Vjcomk9E`.

**Conclusion: PASS.** Verified findings and evidence are correct; multi-vendor independence is not claimed.

## T15 — config merge

**Preconditions:** temporary project with an existing `.opencode/opencode.jsonc` containing a comment, a custom `model`, `"skills": ["./user-skills"]`, `experimental.todo: false`, and `experimental.other: 1`.

**Input:** run `scripts/pstack/lib/install-adapter.mjs` against the temp project.

**Expected:** add `.opencode/pstack/skills` once; preserve the comment, custom model, existing skill, `todo: false`, and `other`.

**Actual:** the merged file kept all of them; the skills array became `[".opencode/pstack/skills", "./user-skills"]`; the entry appeared once; the script emitted a note that `experimental.todo` is false and the fallback checklist applies.

**Conclusion: PASS.**

## T16 — remote sync, rebuild, verify

**Preconditions:** network access to GitHub.

**Input:**

```sh
scripts/pstack/sync-upstream.sh --ref main
scripts/pstack/build-opencode-skills.sh
scripts/pstack/verify-migration.sh
```

**Expected:** clone upstream, record SHA, rebuild from the snapshot, pass verification.

**Actual:** remote clone resolved `8b41f6814e682e6c9614ab8537724a0dc72bdc3a`; snapshot recorded 643 files, 60 skills, 22 playbooks; build completed with 60 skills, 17 patches, 10 agents, 35 commands; verify passed 31/31.

**Conclusion: PASS.**

## T17 — `/poteto-help` command

**Preconditions:** command registry loaded.

**Input:** `/poteto-help which skill should I use to review a pull request? Answer in one line and stop.`

**Expected:** select `poteto-runner`, load `poteto-help`, answer with a real skill.

**Actual:** session agent `poteto-runner`; the user prompt contained the command template and no generated marker; the reply was “`/interrogate` — different models review the diff and try to break it (source: `.opencode/pstack/skills/poteto-help/SKILL.md`).”

**Session:** `ses_d9ccf1196ffekuf1rw9nLkWLs5`.

**Conclusion: PASS.**

## Acceptance mapping

### P0

| Item | Result | Evidence |
|---|---|---|
| Upstream completeness | PASS | T0, T16; SHA and 643 files recorded |
| Skills | PASS | T0, T1; 60/60 |
| Principles | PASS | T0; 24 leaf skills, all named principles resolve |
| Playbooks | PASS | T0, T2, T4; 22 files, verbatim step text |
| Main entry | PASS | T2; command selects runner and loads skill |
| Main agent | PASS | T2, T10; runner owns the workflow |
| Subagent | PASS | T6, T7, T9; delegation, parallel, no nesting |
| Tool mapping | PASS | T3, T5, T12; todo, setup, missing external skill |
| Test verification | PASS | T10, T11, T14 |
| User config | PASS | T15; additive merge |

### P1

| Item | Result | Evidence |
|---|---|---|
| Slash Commands | PASS | T2, T17; 35 commands registered and targeted |
| Model roles | PASS with partial fidelity | T5, T5b; per-agent lines work; per-playbook code roles collapse |
| Swarm | PASS for parallel topology | T7; full `/swarm` skill not separately run |
| Arena | PASS for same-model; multi-model not configured | T13; labeled same-model |
| Interrogate | PASS | T14; verified findings |
| Sync mechanism | PASS | T16; remote sync, rebuild, verify |

### P2

| Item | Result | Evidence |
|---|---|---|
| Cursor-only capabilities | Transparently marked | T12; COMPATIBILITY and MIGRATION; Automations/Benny/Bugbot/loop/cloud/Custom Mode not migrated |

## Not tested

- A real GitHub PR: no authenticated remote was used. `gh`/`origin` commands remain upstream text.
- A full multi-vendor panel: no distinct models were assigned. Same-model behavior was verified and labeled.
- A full `/swarm` skill run: the required parallel-subagent topology was verified directly in T7.
- Cursor Automations, Benny, Bugbot, and Routines webhooks: no equivalent exists; they are marked NOT SUPPORTED.
- Windows and Linux: only macOS 26.6.2 was tested.
