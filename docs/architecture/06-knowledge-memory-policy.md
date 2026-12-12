# 06 - Knowledge, memory and policy

## 1. Layout of `.skillfa/` in a target repo

```
.skillfa/
  config.yml            committed   hosts, mode, packs, analyzer toggles, paths
  policy.yml            committed   write authority, commands, budget, risk tags, autonomy
  manifest.json         committed   injection ledger (doc 05)
  skillfa.lock          committed   pinned core/pack/schema versions + hashes
  profile.json          configurable generated facts (default: committed, stable-sorted; can be ignored)
  knowledge/            committed   curated, evidence-backed notes
    overview.md  architecture.md  conventions.md  commands.md  glossary.md  gotchas.md
    areas/<area>.md                 per-area notes (also usable as nearest-ancestor context)
  memory/
    decisions/NNNN-title.md committed  ADR-lite, written via sf-remember
    inbox/*.md             committed?  agent proposals awaiting curation (default: ignored)
  skills/               committed   project skills
    _extend/<skill>.<slot>.md       extension slot files
  playbooks/            committed   project playbooks
  state/                ignored     runs.jsonl, caches, updates/, sessions
```

Rule: **everything is plain text a human can read, diff and edit.** No binary stores, no databases.

### 1.1 `config.yml`

Every key is optional except `schemaVersion`; unknown keys are rejected so typos surface. Schema:
`schemas/config.schema.json` (source: `packages/core/src/schemas/config.ts`).

```yaml
schemaVersion: 1
mode: team                      # team | local | global | skills-only | ci   (doc 05 s.2)
hosts: [claude-code, junie]     # adapter ids; empty = detect
packs:
  - { id: java-spring, version: "^0.1.0" }
  - { id: acme-internal, source: vendor/skillfa-packs/acme }   # local dir or git URL; omit for bundled
analyzers: { hotspots: true, ownership: false }                # per-analyzer toggles
paths: { include: ["src/**"], exclude: ["**/generated/**"] }   # analyzer scope; empty include = whole repo
guard: { failMode: closed }     # open | closed (doc 07 s.6)
profile: { commit: true }       # false = profile.json is git-ignored (s.8)
scripts:                        # executable pack scripts need an explicit allowlist (doc 08 T2); hash pinned in skillfa.lock
  allow: [{ pack: acme-internal, script: scripts/detect.mjs }]
```

## 2. Profile (facts plane artifact)

`profile.json` is produced by analyzers, schema-validated, stable-ordered, and carries provenance.

| Section | Fields |
|---|---|
| `repo` | root, vcs, defaultBranch, headCommit, dirty, workspaces[] |
| `languages` / `frameworks` | name, share, version evidence (file:line) |
| `commands` | build, test (all / single / changed), lint, format, run, with `source` (script path or heuristic) and `confidence` |
| `modules` | path, kind (app/lib/test/infra), language, deps[], inbound[] |
| `entrypoints` | mains, HTTP routes (when cheap), CLI bins, schedulers |
| `tests` | frameworks, locations, naming, coverage map if a report exists (path -> %), flaky list if known |
| `hotspots` | path, churn(90d), authors, complexity, fixCommitRatio, score |
| `ownership` | CODEOWNERS or top authors per area |
| `ci` | providers, workflows, required checks |
| `riskTags` | path globs -> tags (from policy + packs) |
| `conventionSources` | AGENTS/CLAUDE/CONTRIBUTING/ADR/lint/editorconfig/`.specdd` files found |
| `meta` | schemaVersion, generatedAt (excluded from hash), analyzer versions, partial/timeouts |

The v0 schema (`profile.schema.json`) models only `repo`, `languages`, `frameworks`, `commands` and `meta`; the
other sections pass through unvalidated until M2 adds them.

Analyzer plugin contract: `{ id, version, appliesTo(repo), run(ctx): Promise<Partial<Profile>>, cacheKey(ctx) }`,
pure over the working tree + git, no network, time-boxed; failures yield `meta.partial` not a crash.

## 3. Knowledge files

Each file has frontmatter so freshness and trust are machine-checkable:

```markdown
---
kind: architecture            # overview | architecture | conventions | commands | glossary | gotcha | area
status: curated               # draft | curated
confidence: high              # high | medium | low
verifiedAt: 3f9c1ab           # commit at which sources were last confirmed
sources:                      # globs/paths this note depends on
  - src/billing/**
  - docs/billing.md#invoices
---
# Billing architecture
...claims, each non-trivial one with (path:line) evidence...
```

### 3.1 Freshness algorithm (`skillfa knowledge stale`)

For each note: `changed = git diff --name-only verifiedAt..HEAD` intersect `sources`. If non-empty ->
`STALE(changedFiles)`. Context output marks stale chunks; skills must re-verify before relying and may refresh via
`sf-discover --area` or `sf-remember`. `sources` missing -> `UNANCHORED` (lint warning, confidence capped at low).

### 3.2 Trust rules

- A claim without evidence may be stored only as `confidence: low` and `status: draft`.
- Agents propose; curation promotes (human, or auto at `auto` autonomy with evidence validation).
- Contradictions: new evidence beats old notes; `sf-remember` records supersession in the note, not silently.
- Never store secrets, personal data, or raw logs; `knowledge lint` scans with the same secret patterns as `guard`.
- Size caps: each note <= 300 lines; `areas/` preferred over growing `architecture.md`.

## 4. Memory

| Artifact | Written by | Contains | Lifecycle |
|---|---|---|---|
| `memory/inbox/<ts>-<slug>.md` | any skill (via `memory propose`) | proposed fact/gotcha/decision + sources + why it matters | accepted/rejected/expired by `sf-remember`; expire after 30 days |
| `knowledge/**` | `sf-discover`, `sf-map`, `sf-remember` | current-state facts | refreshed when stale |
| `memory/decisions/NNNN-*.md` | `sf-remember`, humans | why a non-obvious choice was made during agent work (context, decision, consequences, links) | append-only; superseded, never deleted |
| `state/runs.jsonl` | CLI/hooks | event journal (doc 08) | local, rotated; feeds forge and evals |

## 5. Context resolver (`core/context`)

```
resolve(target, opts{sections, budgetTokens, depth}):
  1. normalise target -> repo-relative path (+ workspace)
  2. layers = [policySlice, nearestAreaNotes, workspaceKnowledge, rootKnowledge, conventionSources, facts]
  3. select chunks by (a) section filter (b) path-glob match on `sources` (c) heading relevance to task keywords
  4. attach freshness + provenance to each chunk
  5. rank: layer proximity > freshness > confidence; cut to budget; report what was cut
  6. return { chunks[], policyVerdict, facts, omitted[] }
```

Soft links follow the same idea as `specdd resolve --depth`: area notes may list `related:` paths; `depth`
bounds how far the resolver follows (default 1). Cycle-protected.

## 6. Policy

```yaml
# .skillfa/policy.yml
schemaVersion: 1
autonomy: assist                       # observe | propose | assist | auto
paths:
  readonly:  ["vendor/**", "**/generated/**", "dist/**"]
  protected: ["**/migrations/**", ".github/workflows/**", "infra/prod/**"]   # edit only with explicit approval
  writable:  []                        # optional allowlist; empty = everything not readonly/protected
  overrides:
    - { glob: "src/billing/**", autonomy: propose }
risk_tags:
  auth: ["**/auth/**", "**/security/**"]
  payments: ["src/billing/**"]
  data: ["**/migrations/**", "**/*Repository*"]
commands:
  allow: ["npm test*", "mvn -q test*", "git status", "git diff*"]
  ask:   ["npm install*", "mvn install*", "git commit*"]
  deny:  ["rm -rf*", "git push --force*", "curl * | sh", "* .env*"]
secrets:
  deny_read: ["**/.env*", "**/*.pem", "**/id_rsa*", "**/secrets/**"]
change_budget: { max_files: 15, max_loc: 600, max_new_deps: 0 }
require:
  tests_for_behavior_change: true
  characterization_for_untested: true     # or waiver recorded in the report
  cleanup: touched-lines                  # none | touched-lines
contracts_frozen: ["openapi/**", "**/*.proto", "db/schema.sql"]
```

### 6.1 Evaluation rules

1. `deny` (commands, secrets, readonly) always wins.
2. Otherwise the **most specific** matching glob wins; ties -> the more restrictive.
3. `protected` and `contracts_frozen` turn an `allow` into `ask`.
4. Effective autonomy = min(request, global, path override, risk cap) (doc 04 s.2).
5. Unknown path/command -> `ask` (never silent allow).

### 6.2 Enforcement tiers

| Tier | Where | Mechanism | Strength |
|---|---|---|---|
| T1 Prompt | all hosts | skills + AGENTS block quote the effective rules | advisory |
| T2 Hook | hosts with pre-tool hooks | `skillfa guard` called per tool use; returns allow/ask/deny with reason (doc 07 s.6) | blocks at action time |
| T3 CI/pre-commit | any | `skillfa check --diff <base>`: protected paths, budget, frozen contracts, tests present, secrets, manifest drift | blocks at merge time |

Safe defaults generated by `init`: starter policy from detected stack/packs; `readonly` for vendored/generated
dirs found, `protected` for migrations and CI workflows found, `autonomy: assist` in team mode and `observe`
for the first `discover` run in `local` mode.

## 7. Foreign convention ingestion

`conventionSources` are *linked, not copied*: `conventions.md` summarises and points to them with sources so the
note goes stale when they change. Ingestors (plugin interface, M2): `agents-md`, `contributing`, `adr-dir`,
`editorconfig/lint`, `ci-config`, and optional `specdd` (reads `.specdd/bootstrap*.md` and `.sdd` Must/Must
not as read-only authority hints - the compatibility bridge to plugin-junie's world).

## 8. Git policy summary

| Path | Default |
|---|---|
| `config.yml`, `policy.yml`, `manifest.json`, `skillfa.lock`, `knowledge/`, `memory/decisions/`, `skills/`, `playbooks/` | committed |
| `profile.json` | committed (stable ordering keeps diffs small); `config.profile.commit: false` to ignore |
| `memory/inbox/`, `state/`, `bundle/` | ignored |
