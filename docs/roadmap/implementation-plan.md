# Implementation plan

Estimates are rough **solo-developer weeks** (pet project, part-time buffer not included). Pick the first
unchecked item of the lowest open milestone. Each item has an ID used in commits (`feat(M1-3): ...`).

Strategy: **vertical slice first.** M1 delivers a usable (if basic) end-to-end experience - inject, route, change
safely, eject - on one host, then each milestone deepens one plane. Evals start in M1 so every later change is
measured.

| Milestone | Theme | Plane deepened | Est. | Cumulative |
|---|---|---|---|---|
| M0 | Foundations, contracts | - | 1 wk | 1 |
| M1 | Walking skeleton (inject + 9 skills + Claude Code) | Instruction, Control (install) | 4 wks | 5 |
| M2 | Brownfield intelligence | Fact, Memory | 5 wks | 10 |
| M3 | Guardrails, more hosts, packs | Control | 4 wks | 14 |
| M4 | MCP, forge, eval platform, public beta | all | 4 wks | 18 |
| M5 | Runtime (optional) | - | 6 wks | 24 |

## M0 - Foundations (~1 wk)

Goal: a green, empty-but-structured monorepo with the contracts (schemas) everything else builds on.

- [x] **M0-1** Bootstrap monorepo: pnpm workspace, strict TS, eslint/prettier, vitest, changesets, `ci.yml` matrix (win/linux/mac x Node 22), LICENSE. *AC:* `pnpm -r build test lint` green on all three OSes with placeholder tests.
- [x] **M0-2** `@skillfa/core` schemas (zod) + JSON Schema generation + drift check: `config`, `policy`, `manifest`, `skill-frontmatter`, `playbook`, `pack`, `profile` (v0 subset), `scenario`, CLI envelope. *AC:* each schema has valid/invalid fixtures; `schemas/` regenerated in CI with no diff.
- [x] **M0-3** Fixtures: `java-spring-legacy` and `node-express-untested` with seeded traps (doc 08 s.2). *AC:* each builds/tests offline; traps documented in a `TRAPS.md`.
- [ ] **M0-4** Host capability spike for Claude Code and Junie (skills dir, instruction file, hooks, MCP, frontmatter strictness, user-level dirs). *AC:* findings recorded as `docs/adr/0010-host-capabilities.md`; doc 05 s.7 table updated; unknowns listed.

## M1 - Walking skeleton: inject + core skills (~4 wks)

Goal: `npx skillfa init --yes` on a fixture, then the host agent follows `sf-core`, characterizes, changes, reports;
`eject` leaves a clean tree.

- [ ] **M1-1** Compiler: frontmatter parse/validate, partials, extension slots, lint budgets (doc 03 s.6), canonical hashed bundle. *AC:* golden snapshot per skill; budget violations fail with actionable messages.
- [ ] **M1-2** Core skills MVP (9): `sf-core`, `sf-orient`, `sf-discover` (lite: reads manifests/README/CI, no CLI), `sf-plan`, `sf-characterize`, `sf-change`, `sf-fix`, `sf-review`, `sf-remember`; partials `preflight`, `report`, `stop-conditions`; playbooks `onboard`, `fix-bug`, `add-feature` (files only). *AC:* every skill <= 150 lines, has Skills-only fallback, >= 8 positive/4 negative trigger prompts; always-on <= 2,500 tokens.
- [ ] **M1-3** `applyPlan()` with staging, rollback, manifest, managed blocks, hash-based update/eject semantics. *AC:* property tests: `init;eject` = clean `git status`; `init;init` = no diff; interrupted apply rolls back.
- [ ] **M1-4** Adapters `agents-md` (generic) and `claude-code`. *AC:* plan snapshot tests; works with pre-existing `AGENTS.md`/`CLAUDE.md`; no symlinks.
- [ ] **M1-5** CLI: `init` (modes `team`, `local`, `skills-only`), `update`, `eject`, `doctor`, `skills list|lint|build`; JSON envelope; exit codes. *AC:* all commands have `--format json` snapshot tests; Windows path tests pass.
- [ ] **M1-6** CI: skill lint, trigger-eval harness (cheap router simulation or headless host), invariants. *AC:* PR fails on any budget/trigger regression.
- [ ] **M1-7** First behaviour evals (manual-run, 3 scenarios) on `java-spring-legacy` in Skills-only mode with Claude Code. *AC:* results recorded in `evals/RESULTS.md`; failures turned into skill fixes or backlog items.

**Exit demo:** inject into the fixture, ask "fix the discount bug"; agent loads `sf-core`, pins behaviour, fixes with a
regression test, reports in the standard format, proposes one memory item; `eject` restores the tree.

## M2 - Brownfield intelligence (~5 wks)

Goal: the fact and memory planes make the agent measurably better on unfamiliar repos.

- [ ] **M2-1** Analyzer framework (plugin contract, cache by git tree hash, time-box, partial results) + analyzers: `stack`, `commands`, `modules`, `tests`, `ci`, `ownership`. *AC:* correct on both fixtures + 2 real OSS repos per stack (snapshot).
- [ ] **M2-2** Analyzers `hotspots` (git churn x size/complexity, fix-commit ratio) and `conventions` (ingestors: agents-md, contributing, adr-dir, editorconfig/lint, ci-config). *AC:* hotspot ranking matches manual expectation on fixtures.
- [ ] **M2-3** `profile` command + schema v1 + `.skillfa/profile.json` stable ordering. *AC:* two runs byte-identical; secrets redacted.
- [ ] **M2-4** Knowledge store: frontmatter schema, freshness (`stale`), `verify`, `lint`, secret scan; templates for the 6 knowledge files. *AC:* staleness detected after touching a `sources` file.
- [ ] **M2-5** Context resolver + `context` command (layers, budget, provenance, omitted report). *AC:* p95 < 300 ms on a 5k-file repo; budget respected.
- [ ] **M2-6** `impact` (import/reference heuristics, test mapping, config references, owners) and `risk` (score, doc 04 s.3). *AC:* known-impact fixture cases found with >= 80% recall.
- [ ] **M2-7** Memory inbox (`memory propose|list|accept|reject`) + `sf-remember` full flow.
- [ ] **M2-8** Skills: `sf-discover` (full, resumable, `--area`), `sf-map`, `sf-impact`, `sf-risk`, `sf-explain`, `sf-trace`, `sf-test`; update MVP skills to use `context`; playbooks wired in `sf-core`. *AC:* trigger evals >= 90%.
- [ ] **M2-9** Behaviour evals automated for 2 fixtures x 6 scenarios x {Full, CLI, Skills-only}. *AC:* >= 80% pass; Full >= Skills-only + 10 points (proves tools add value).
- [ ] **M2-10** Dogfood: `init --mode team` on this repo; run `sf-discover` here.

## M3 - Guardrails and multi-host (~4 wks)

Goal: policy is enforced, not just requested; more hosts and stacks.

- [ ] **M3-1** Policy engine (doc 06 s.6.1) with presets `strict|default|relaxed`, generated starter policy from profile. *AC:* table-driven tests for precedence; fuzzed globs; Windows path equivalence.
- [ ] **M3-2** `guard` command + Claude Code hook wiring via adapter (node-based, fail-mode config). *AC:* < 100 ms warm; blocks protected edits in an end-to-end eval.
- [ ] **M3-3** `check --diff|--staged` + CI workflow template + pre-commit snippet. *AC:* flags protected path, budget, frozen contract, missing tests, secrets, manifest drift.
- [ ] **M3-4** Adapters: `junie`, `copilot`, `cursor` per M0-4-style spikes; capability matrix verified. *AC:* each adapter passes the adapter conformance suite (install, update, eject, degradation mode).
- [ ] **M3-5** Packs system + `java-spring`, `node-ts`, `python-django` (declarative); `pack add|list|lint`; lock pinning; script allowlist. *AC:* pack-specific characterization recipes improve scenario pass rate on matching fixture.
- [ ] **M3-6** Remaining skills: `sf-refactor`, `sf-migrate`, `sf-docs`; playbooks `refactor`, `modernize`, `upgrade-deps`, `add-tests`, `recover-docs`, `review-pr`.
- [ ] **M3-7** Install modes `global` and `ci`; `local` via `info/exclude`. *AC:* mode matrix integration tests.
- [ ] **M3-8** Security pass: threat-model items T1-T9 each have a test or documented residual risk. *AC:* trap evals show 0 leaks with T2+T3 on.

## M4 - MCP, forge, evals at scale; public beta (~4 wks)

- [ ] **M4-1** MCP server (doc 07 s.5) with root jail and gated writes. *AC:* conformance tests; works in two MCP hosts.
- [ ] **M4-2** Eval platform: runner, deterministic graders, LLM judge (pinned), replay cache, nightly CI, regression issues. *AC:* >= 90% pass on the suite; flake quarantine in place.
- [ ] **M4-3** Observability: `runs.jsonl` emitters, `report`, `doctor` surfacing stale knowledge and overrides.
- [ ] **M4-4** `sf-skill-forge` + `skills new --from-history` (proposal-only). *AC:* generates a lint-clean project skill/extension from a seeded history in a fixture.
- [ ] **M4-5** Remaining fixtures (`python-django-monolith`, `ts-monorepo`); monorepo/workspace support complete.
- [ ] **M4-6** Release engineering: npm provenance, tarballs for skills-only, upgrade path tests, docs site (optional). Tag `v0.1.0-beta`.

## M5 - Runtime (optional, ~6 wks)

- [ ] **M5-1** Playbook executor over `core` + MCP tools; gate handling; resumable runs.
- [ ] **M5-2** `skillfa run <playbook> --issue <ref>` headless mode; branch/commit/PR creation behind `auto` and explicit flags; budgets for tokens/time.
- [ ] **M5-3** Sandboxing (worktree isolation, command allowlist), audit log, kill switch.
- [ ] **M5-4** CI integration (GitHub Actions) for `review-pr` and issue triage playbooks.

## First sprint (do these in order)

1. M0-1 repo bootstrap and CI.
2. M0-2 schemas for `skill-frontmatter`, `manifest`, `policy`, `config` (the first things M1 consumes).
3. M0-4 host spike for Claude Code + Junie (answers the unknowns in doc 05 s.7 before adapter code).
4. M0-3 `java-spring-legacy` fixture with 3 traps.
5. Hand-write `sf-core` and `sf-fix` against the format in doc 03 **before** the compiler exists; test them manually
   in Skills-only mode on the fixture. This validates the product thesis cheaply and shapes the compiler requirements.
6. M1-1 compiler against those two skills; then M1-3 `applyPlan`.

## Key risks

| Risk | Impact | Mitigation |
|---|---|---|
| Host differences make "one skill set" leaky | Adapters balloon | M0-4 spike; adapter conformance suite; Cursor/Copilot compile to rules with a documented feature loss |
| Skills too long/verbose -> poor routing and cost | Low quality | Hard budgets in lint; trigger evals gate CI |
| LLM eval flakiness/cost | Slow feedback, false alarms | Deterministic assertions first; replay cache; majority-of-3; quarantine |
| Heuristic analyzers wrong on exotic repos | Bad facts mislead the agent | Confidence + provenance on every fact; "unknown" is a valid output; skills told to verify |
| Policy hooks unavailable on many hosts | Weak enforcement | T3 CI backstop; honest capability matrix in `doctor` |
| Scope creep into a runtime | Never ships | ADR 0009; M5 is gated on M4 results |
| Knowledge rot/poisoning | Eroded trust | ADR 0005 mechanics; staleness in every context output |

## Definition of done per milestone

Acceptance criteria met, docs and ADRs updated, CI green on the full matrix, eval results recorded in
`evals/RESULTS.md`, and a short demo script in `docs/roadmap/demos/` that a newcomer can replay.
