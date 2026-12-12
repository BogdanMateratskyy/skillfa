# 02 - System architecture

## 1. Context

```mermaid
flowchart LR
  Dev([Developer]) -->|prompts| Host
  subgraph Host["Host agent (Claude Code / Junie / Copilot / Cursor / Codex)"]
    LLM[LLM loop + tools]
  end
  subgraph Repo["Target repository"]
    Src[(source code)]
    SF[".skillfa/ + adapter files"]
  end
  Host -->|reads skills, calls CLI/MCP, edits| Repo
  Pkg[["skillfa (npm)"]] -->|init / update / eject| SF
  CI[[CI]] -->|skillfa check / eval| Repo
  SF -.->|facts, policy, knowledge| LLM
```

Skillfa never sits *between* the developer and the LLM in phases M1-M4; it shapes what the host agent reads,
what it can do (guard hooks) and what it remembers. Only the optional runtime (M5) owns an agent loop.

## 2. The four planes

| Plane | Contents | Consumer | Nature |
|---|---|---|---|
| **Instruction** | Core skills, packs, playbooks, project skills, AGENTS managed block | LLM | Prose, versioned, token-budgeted |
| **Fact** | Analyzers, `profile.json`, `skillfa context/impact/risk` | LLM (via CLI/MCP) and humans | Deterministic, cacheable, JSON |
| **Control** | `policy.yml`, `guard` hook, `check`, manifest | Host hooks, CI, init/eject | Deterministic, enforceable |
| **Memory** | `knowledge/`, `memory/decisions`, learnings inbox, run journal | LLM and humans | Markdown + frontmatter, evidence-backed, freshness-tracked |

The separation is the core architectural idea: instructions tell the model *how to behave*, facts tell it *what
is true*, control limits *what it may do*, memory records *what was learned*. Each plane can be missing and
the system degrades (s.6) instead of failing.

## 3. Containers

```mermaid
flowchart TB
  subgraph Build["Skillfa source (this repo)"]
    SK[skills/ + packs/ + playbooks/ + partials]
    CMP[compiler]
    AD[adapters]
    CORE[core lib]
    AN[analyzers]
    CLI[cli]
    MCP[mcp server]
    RT[runtime - M5]
    EV[evals + fixtures]
  end
  SK --> CMP --> AD
  CORE --> CMP & AD & AN & CLI & MCP & RT
  AN --> CORE
  CLI --> CMP & AD & AN
  MCP --> AN & CORE
  RT --> MCP
  EV --> CLI
```

| Container | Responsibility | Key interface |
|---|---|---|
| `skills/`, `packs/`, `playbooks/` | Canonical instruction content | Skill format (doc 03) |
| `compiler` | Validate, resolve partials/packs/extensions, emit canonical bundle, lint budgets | `compile(inputs) -> Bundle` |
| `adapters/*` | Per-host install plan, format transform, optional hooks | `HostAdapter` (doc 05) |
| `core` | Schemas (zod -> JSON Schema), policy engine, knowledge store, context resolver, manifest, config | TS library API |
| `analyzers` | Deterministic repo facts via plugin interface | `Analyzer.run(repo) -> Facts` |
| `cli` | Human/agent/CI entry point | Commands (doc 07) |
| `mcp` | Same capabilities as tools/resources for any MCP host | MCP tools (doc 07) |
| `runtime` (M5) | Standalone agent loop + playbook executor, headless CI mode | `skillfa run` |
| `evals` | Fixture repos, scenarios, graders | `skillfa eval` |

## 4. Core runtime flows

### 4.1 Injection

```mermaid
sequenceDiagram
  actor U as User
  participant C as skillfa init
  participant A as Analyzers
  participant AD as Adapters
  participant R as Repo
  U->>C: npx skillfa init
  C->>R: detect hosts, stack, existing AGENTS/CLAUDE files
  C->>A: quick profile (stack, commands)
  C->>U: show plan (files to create, blocks to append) [dry-run]
  U->>C: confirm (--yes)
  C->>AD: plan(hosts, mode)
  AD->>R: write .skillfa/*, host skills, managed blocks
  C->>R: write manifest.json + skillfa.lock
  C->>U: next step: ask your agent "run sf-discover"
```

### 4.2 A task (fix a bug), instruction + fact + control planes together

```mermaid
sequenceDiagram
  actor U as Developer
  participant H as Host agent
  participant S as Skills (sf-core, sf-fix, ...)
  participant T as skillfa CLI/MCP
  participant R as Repo
  U->>H: "Orders over 100 get no discount, fix it"
  H->>S: AGENTS block -> load sf-core -> route: fix
  H->>T: context src/orders/Discount.java
  T-->>H: conventions, owner, hotspot, tests, policy for path, risk tags
  H->>S: sf-fix -> sf-characterize (pin current behaviour)
  H->>R: write characterization test, run baseline (command from profile)
  H->>T: guard (PreToolUse) for each edit
  H->>R: minimal fix, run tests
  H->>T: check --diff (budget, protected paths, tests present)
  H->>S: sf-review (self) -> Report
  H->>T: memory propose (learning: "discount rule lives in X")
  H-->>U: report: context used, change, verification, uncertainty
```

### 4.3 Update

`skillfa update` compares `manifest.json` hashes: pristine files are replaced, user-modified files are kept
and reported with a diff, new skills are added, removed skills are deleted only if pristine. Knowledge,
memory, policy and project skills are never overwritten.

## 5. Context resolution (the "context chain")

For a target path `T`, `skillfa context T` builds, in precedence order (nearest wins on conflict, `deny`
always wins in policy):

1. `.skillfa/policy.yml` verdict for `T` (write authority, risk tags, command rules)
2. Area notes for `T` (`.skillfa/knowledge/areas/**`, optional nearest-ancestor `SKILLFA.md`)
3. Workspace/package knowledge and profile slice (monorepos)
4. Root knowledge (`overview`, `architecture`, `conventions`, `commands`, `gotchas`)
5. Foreign convention sources (AGENTS.md, CLAUDE.md, CONTRIBUTING, ADRs, lint configs, optional `.specdd`)
6. Facts: owners, hotspot score, related tests, inbound/outbound dependency edges

Output is token-budgeted (`--budget`), chunked by heading, and every chunk carries its source and freshness.

## 6. Degradation modes

| Mode | Available | Behaviour |
|---|---|---|
| **Full** | Skills + CLI/MCP + host hooks + CI | Facts on demand, enforced policy, memory curation |
| **CLI** | Skills + CLI (no hooks) | Policy is checked by the agent calling `guard`/`check`; CI enforces |
| **Skills-only** | `SKILL.md` files only (`cp -R` install) | Skills use fallback instructions: read manifests/configs directly, no profile, prompt-level policy |

Each skill declares both paths in its `Preflight` section; evals run all three modes (doc 08).

## 7. Cross-cutting concerns

- **Determinism & idempotence**: same inputs -> byte-identical outputs (sorted keys, no timestamps in hashed content).
- **Versioning**: semver for skills, packs, schemas, CLI; `skillfa.lock` pins them; `schemaVersion` in every JSON/YAML artifact; CLI reads `n-1` schema.
- **Performance**: analyzers incremental (cache keyed by git tree hash), time-boxed (default 60 s, partial results allowed), respect `.gitignore`.
- **Large repos / monorepos**: workspace detection, per-workspace profile slices, lazy area discovery.
- **i18n/encoding**: UTF-8, LF normalised on write unless the target file uses CRLF (preserved).
- **Observability**: `.skillfa/state/runs.jsonl` local event journal (doc 08).
