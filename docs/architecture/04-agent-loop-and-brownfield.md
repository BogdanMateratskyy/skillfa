# 04 - Agent loop and brownfield behaviour

"Behaves like an agent" in Skillfa means: a **defined operating loop**, **explicit gates**, and **persistent
memory**, expressed as skills and enforced by tools - not a new LLM runtime (see ADR 0001, ADR 0009).

## 1. Operating loop

```mermaid
flowchart LR
  R[1 Route] --> O[2 Orient] --> S[3 Scope] --> N[4 Safety net] --> P[5 Plan] --> A[6 Act] --> V[7 Verify] --> RP[8 Report] --> M[9 Remember]
  V -- fail --> A
  S -- risk high --> G1{{human gate}}
  P -- needs approval --> G2{{human gate}}
```

| Step | Skill(s) | Input | Output | Gate / stop |
|---|---|---|---|---|
| 1 Route | `sf-core` | user request | intent, playbook, autonomy | ambiguous + risk >= medium -> ask |
| 2 Orient | `sf-orient`, `sf-discover` (if no profile) | `.skillfa/` | loaded context chain, freshness | stale/absent knowledge -> refresh scope first |
| 3 Scope | `sf-impact`, `sf-risk` | target, profile | files, owners, blast radius, risk class | risk=high -> human ack |
| 4 Safety net | `sf-characterize` | target lacking tests | baseline-green pinned behaviour | cannot pin -> explicit waiver recorded |
| 5 Plan | `sf-plan` | scope | steps, authority, verification | `autonomy<=propose` or risk>=medium -> approval |
| 6 Act | `sf-change`/`sf-fix`/`sf-refactor`/`sf-migrate` | plan | minimal diff | every edit passes `guard`; budget from policy |
| 7 Verify | `sf-test`, `sf-review` | diff | commands run, baseline vs after, `check --diff` | failure -> back to Act (max 3 loops, then stop and report) |
| 8 Report | all (report partial) | everything | standard report | - |
| 9 Remember | `sf-remember` | report | memory proposals -> inbox | never auto-writes to `knowledge/` below `auto` autonomy |

## 2. Autonomy levels

| Level | Meaning | Allowed | Default for |
|---|---|---|---|
| `observe` | Read-only | read, run read-only commands | `init --mode local` first run, unfamiliar repos |
| `propose` | Produce plans/diffs, apply nothing | + write plans to `.skillfa/state` | high-risk areas |
| `assist` (default) | Act with gates | + edit allowed paths, run `allow` commands, ask for `ask` commands | normal work |
| `auto` | Act within policy, no routine gates | + auto-accept memory, auto-commit to a branch if enabled | CI/headless (M5), trusted repos |

Effective autonomy for a task = `min(user request, policy.autonomy, path override, risk cap)`. Risk caps:
`high` -> `propose`, `medium` -> `assist`, `low` -> as configured.

## 3. Risk classification

Deterministic part (`skillfa risk <paths>`): score from

- hotspot (churn x complexity, bug-fix commit ratio), 
- test absence/coverage of the target (from profile),
- risk tags from policy/pack globs (`auth`, `payments`, `data`, `migration`, `infra`, `public-api`, `secrets`),
- fan-in (inbound dependency count) and cross-module spread of the change,
- diff size vs `change_budget`.

`sf-risk` adds judgement (public contracts, irreversibility, external systems, concurrency) and outputs
`low|medium|high` + reasons + "smallest safe next step". Disagreement between tool and model resolves to the
**higher** class.

## 4. Brownfield doctrine (rules baked into skills)

1. **Learn before touching** - no edit without a loaded context chain and known write authority (P4).
2. **Mine conventions** - before writing, find 2-3 sibling implementations and match naming, layering,
   error handling, logging and test style. Record the mined convention in `conventions.md` with sources.
3. **Characterize before change** - for code without tests: write the thinnest test that pins current
   *observed* behaviour (including bugs, flagged as such) at the nearest seam; only then change it. If impractical
   (UI, IO, time), record a waiver and use a manual verification script instead.
4. **Find seams** - prefer extension at existing boundaries (interfaces, DI points, config, feature flags);
   introduce a seam as its *own* small commit when needed.
5. **Smallest reversible step** - minimal diff; no drive-by reformat; "boy-scout" cleanup only inside lines
   already touched and only if policy `cleanup: touched-lines`.
6. **Don't trust docs over code** - docs/comments are hypotheses; mark them `unverified` until confirmed by
   code, tests or runtime behaviour.
7. **Evidence or label** - claims cite `path:line`/command output; otherwise labelled `inference` or `unknown`.
8. **Respect existing automation** - run the project's own build/test/lint (from profile), never introduce
   a parallel toolchain; fix only failures you caused unless asked.
9. **Public contracts are frozen by default** - API shapes, DB schemas, CLI flags, event formats change only via
   expand/contract with explicit approval.
10. **Leave the repo smarter** - each task ends with memory proposals (new gotchas, commands, ownership,
    decisions), each with sources.

## 5. Brownfield playbooks (v1)

| Playbook | Sequence | Notes |
|---|---|---|
| `onboard` | orient -> discover -> map -> remember | First contact; produces overview/architecture/commands/gotchas drafts |
| `fix-bug` | orient -> fix(reproduce) -> impact? -> characterize? -> fix -> review -> remember | Regression test mandatory |
| `add-feature` | orient -> plan -> impact -> characterize? -> change -> test -> review -> remember | Plan approved when risk >= medium |
| `refactor` | orient -> impact -> characterize -> refactor -> review | Behaviour-preserving, characterization is a hard gate |
| `modernize` | orient -> map -> risk -> plan(strangler/expand-contract) -> migrate(slice) -> review -> remember | One slice per run; each slice shippable and reversible |
| `upgrade-deps` | orient -> impact -> characterize? -> migrate -> test -> review | Changelog/breaking-change digest is cited |
| `add-tests` | orient -> map -> characterize -> test -> review | Targets hotspots without coverage first |
| `recover-docs` | orient -> map -> docs -> review | Marks confidence; no invented behaviour |
| `review-pr` | orient -> impact -> review | Read-only |

## 6. Handling scale and uncertainty

- **Large repos**: never read broadly. Order of discovery: manifests/CI/README -> profile -> area notes ->
  targeted reads (`context <target>`) -> `grep`/symbol search. `sf-discover` is resumable and area-scoped
  (`--area src/billing`), writing knowledge incrementally.
- **Ambiguity**: ask when (a) authority unknown, (b) public contract affected, (c) two plausible behaviours
  and no test decides, (d) risk >= medium. Otherwise state the assumption in the report and proceed.
- **Loop limits**: Act/Verify loop max 3 iterations; then stop with a diagnosis, never thrash.
- **Stop conditions (global)**: policy `deny`, protected path edit needed, secret/credential encountered,
  destructive/irreversible command, failing baseline not caused by us (report, don't "fix" silently).

## 7. Memory behaviour in the loop

- Read: `context` pulls only chunks relevant to the target, each with freshness; stale chunks are flagged
  `STALE (sources changed since <commit>)` and must be re-verified before relying on them.
- Write: agents append **proposals** to `.skillfa/memory/inbox/` (what, why it matters, sources, confidence).
  `sf-remember` (human-confirmed, or auto at `auto` autonomy) promotes proposals to `knowledge/` or
  `memory/decisions/`, deduplicating and rejecting anything without evidence.
