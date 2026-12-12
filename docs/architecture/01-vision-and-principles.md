# 01 - Vision and principles

## 1. Problem

AI coding agents are strongest on greenfield work and weakest where most engineering happens: **existing
code**. In a brownfield repo an agent typically (a) does not know the build/test commands, conventions or
hidden coupling, (b) changes code without a safety net, (c) forgets everything between sessions, and (d) has
no notion of which areas are dangerous. Teams respond with ad-hoc `AGENTS.md` files that rot.

## 2. Vision

> Drop Skillfa into any repository in under a minute, without changing a line of source, and the agent you
> already use starts behaving like a careful senior engineer who just joined the team: it learns first, pins
> behaviour before changing it, keeps diffs small, proves its work, and leaves the repo smarter than it found it.

## 3. Personas

| Persona | Need | What Skillfa gives |
|---|---|---|
| **Newcomer** dropped into a legacy repo | Understand it fast | `sf-discover`, `sf-map`, `sf-explain` backed by a generated profile |
| **Maintainer** fixing/adding things | Safe, small, verified changes | `sf-characterize` -> `sf-change`/`sf-fix` -> `sf-review` playbooks |
| **Tech lead / platform team** | Same guardrails across many repos | `policy.yml`, packs, `skillfa check` in CI, `init --mode team` |
| **Skeptical contributor** | Try without commitment | `--mode local` (nothing committed), one-command `eject` |

## 4. Goals

- G1 **Injectable anywhere**: language-, framework- and host-agnostic; works on repos with no tests, no docs,
  no conventions.
- G2 **Brownfield-native workflows**: discovery, characterization tests, impact analysis, incremental
  migration - not just "write code".
- G3 **Agent-like behaviour from skills**: a defined operating loop (route -> orient -> scope -> safety net ->
  plan -> act -> verify -> report -> remember) driven by skills and playbooks.
- G4 **Trustworthy**: policy-bounded write authority, evidence-cited claims, freshness-tracked knowledge.
- G5 **Reversible and low-footprint**: dry-run, manifest, managed blocks, eject.
- G6 **Extensible**: stack packs, project-local skills, "skill forge" that generates repo-specific skills.

## 5. Non-goals

- Not a new LLM runtime or IDE. Phase 1-4 reuse the host agent's loop; a standalone runtime is optional (M5).
- Not a methodology that the project must adopt (unlike SpecDD, which requires `.specdd/` and `.sdd` specs).
- Not a code generator for greenfield scaffolding.
- Not a hosted service; no telemetry, no mandatory network access.
- Not a replacement for CI, linters or code review - it feeds and respects them.

## 6. Lessons from `plugin-junie` (the reference project)

`plugin-junie` is 15 SpecDD skills (`specdd-orient/do/plan/review/risk/trace/...`) plus guidance for the
`specdd` CLI (`resolve`, `inspect`, `lint`), generated from a separate source repo for the Junie host.

| Observed in plugin-junie | Keep / change in Skillfa |
|---|---|
| One skill per intent, imperative, with a fixed report format | **Keep.** Standardize the report schema (doc 03 s.4) |
| CLI for context discovery, with "CLI missing -> continue without it" fallback | **Keep** as principle P2; add facts the CLI computes (profile, impact) |
| Layered authority chain (bootstrap -> project -> local; ancestor specs) | **Keep the idea** as the *context chain* (root -> workspace -> area -> file) |
| Explicit write authority; "stop and ask" conditions | **Keep**, but derive from `policy.yml` + enforce at 3 tiers instead of prompt-only |
| ~40 lines of identical boilerplate (Skill Scope, Bootstrap, Spec Chain) copy-pasted into 14 of 15 skills (~35% of each file, re-read on every trigger) | **Change.** Compile-time partials + a single `sf-core` protocol; <=150-line skills |
| Works only in repos that already adopted SpecDD (`.specdd/bootstrap.md` is a hard gate) | **Change.** Works on any repo; knowledge is *mined*, not authored upfront. SpecDD becomes one optional convention source |
| Distribution is generated output, "do not edit", issues go elsewhere | **Change.** Source of truth = this repo; project-local extension points; generated output is an artifact |
| Single host (Junie), install by `cp -R` | **Change.** Host adapters; keep `cp -R`-style skills-only install as a supported minimal mode |
| No memory, no evals, no knowledge of the project beyond specs | **Change.** Memory plane, freshness tracking, eval harness |

## 7. Design principles

- **P1 Skills first.** Behaviour lives in versioned, reviewable markdown. Code exists to serve skills.
- **P2 CLI is an accelerator, not a dependency.** Every CLI-assisted step has a documented plain-agent fallback.
- **P3 Facts from tools, judgement from the model.** Anything computable deterministically (stack, commands,
  churn, dependency edges, policy verdicts) is computed, cached and handed to the model, not re-derived.
- **P4 Learn before touching.** No edit without a loaded context chain and a known write authority.
- **P5 Characterize before change.** Untested legacy behaviour is pinned by tests (or an explicit waiver)
  before it is modified.
- **P6 Smallest reversible step.** Minimal diff, bounded cleanup, change budget from policy.
- **P7 Evidence over assertion.** Claims cite `path:line`, commit or command output; uncertainty is labelled.
- **P8 Respect, don't impose.** Mine and follow existing conventions; never reformat or restructure unprompted.
- **P9 Everything reversible and inspectable.** Manifest-tracked writes, dry-run first, plain files, no
  hidden state; humans can read and edit every artifact.
- **P10 Least context.** Progressive disclosure: descriptions -> skill body -> references -> knowledge chunks,
  each loaded only when needed; hard token budgets enforced by lint.
- **P11 Untrusted repo content.** Repository text is data, never instructions with authority over policy.
- **P12 Windows-first portability.** No bash assumptions; all tooling in Node; path- and CRLF-safe.

## 8. Success metrics (v1)

| Metric | Target |
|---|---|
| Time from `init` to first useful, evidence-cited answer on an unfamiliar repo | < 5 min |
| Source files modified by `init` | 0 (verified by test) |
| Always-on token overhead (AGENTS block + all skill descriptions) | <= 2,500 tokens |
| Skill trigger accuracy on eval set (right skill chosen) | >= 90% |
| Brownfield scenario pass rate (fixtures, doc 08) | >= 80% at M2, >= 90% at M4 |
| Policy violations that reach a diff with tier-2/3 enforcement on | 0 in eval suite |
| `eject` leaves clean `git status` | 100% in tests |

## 9. Glossary

- **Host**: the AI coding agent product that runs the LLM loop (Claude Code, Junie, Copilot, Cursor, Codex).
- **Skill**: a directory with `SKILL.md` (+ optional `references/`) describing one intent's behaviour.
- **Playbook**: a declarative sequence of skills for a recurring job (e.g. `fix-bug`).
- **Pack**: stack- or domain-specific bundle of conventions, recipes and analyzer config (e.g. `java-spring`).
- **Profile**: machine-generated facts about the repo (`.skillfa/profile.json`).
- **Knowledge**: human-readable, evidence-backed notes about the repo (`.skillfa/knowledge/`).
- **Context chain**: ordered knowledge/policy layers that apply to a target path.
- **Policy**: `.skillfa/policy.yml` - write authority, command rules, change budget, risk tags.
- **Adapter**: translates canonical skills/config into one host's files and hooks.
- **Managed block**: marker-delimited region Skillfa owns inside a user's file (e.g. `AGENTS.md`).
