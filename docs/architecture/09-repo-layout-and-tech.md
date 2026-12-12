# 09 - Repository layout and technology

## 1. Monorepo layout (target state; created incrementally per the plan)

```
skillfa/
├─ README.md  AGENTS.md  LICENSE  CHANGELOG.md
├─ docs/                      architecture, adr, roadmap (this documentation)
├─ schemas/                   generated `<name>.schema.json` (from zod, committed): config, policy, manifest, skill-frontmatter, playbook, pack, profile, scenario, cli-envelope
├─ skills/                    canonical core skills
│  ├─ _partials/              preflight.md, report.md, stop-conditions.md, ...
│  └─ sf-*/                   SKILL.md, references/, evals/
├─ playbooks/                 fix-bug.yml, onboard.yml, ...
├─ packs/                     java-spring/, node-ts/, python-django/ ...
├─ templates/                 files written into target repos (config.yml, policy presets, AGENTS block, CI workflow)
├─ packages/
│  ├─ core/                   @skillfa/core      schemas, policy engine, context resolver, knowledge store, manifest, applyPlan
│  ├─ analyzers/              @skillfa/analyzers stack, commands, modules, hotspots, tests, ownership, ci, conventions
│  ├─ compiler/               @skillfa/compiler  parse, partials, slots, lint, bundle
│  ├─ adapters/               @skillfa/adapters  claude-code, junie, copilot, cursor, agents-md (+ adapter-kit)
│  ├─ cli/                    skillfa            commander entry, JSON envelope, command modules
│  ├─ mcp/                    @skillfa/mcp       stdio server over core
│  ├─ evals/                  @skillfa/evals     runner, graders, replay cache
│  └─ runtime/                @skillfa/runtime   (M5) playbook executor + agent loop
├─ evals/
│  ├─ fixtures/               brownfield sample repos
│  └─ scenarios/              scenario YAML (+ skills/*/evals triggers)
├─ scripts/                   repo maintenance (node only)
└─ .github/workflows/         ci.yml (matrix), evals-nightly.yml, release.yml
```

Dependency rule (enforced by `dependency-cruiser`): `core` depends on nothing internal;
`analyzers`, `compiler`, `adapters` depend on `core`; `cli`, `mcp`, `evals` depend on those;
`runtime` depends on `mcp`/`core`. No cycles, no deep imports across packages.

## 2. Technology choices

| Concern | Choice | Why / alternative (see ADR 0002) |
|---|---|---|
| Language | TypeScript (strict), ESM | `npx` zero-install injection; first-class Windows; rich ecosystem for YAML/MD/MCP. Alt: Go (single binary), Java/Spring AI (author's strength, heavy for injection) |
| Runtime | Node >= 22.13 LTS | Modern LTS runtime for Windows, macOS, Linux, JVM/.NET/Python shops |
| Package manager | pnpm workspaces + changesets | Fast, strict, monorepo-native |
| Build | tsup (esbuild) per package; CLI bundled to a single `dist/cli.mjs` | Fast cold start for `guard` hook |
| Schemas | zod -> JSON Schema generation | One source of truth for runtime validation + docs + editor support |
| CLI | cac or commander | Small, scriptable |
| Markdown/YAML | `gray-matter`, `remark` (parse only), `yaml` | Round-trip-safe frontmatter and managed blocks |
| Globs | `picomatch` + `fast-glob` (+ `ignore` for .gitignore) | Same matcher in policy, analyzers, context |
| Git | system `git` via `execa` (no libgit2) | Hotspots, diff, staged; Windows-safe quoting |
| Code intelligence | optional `web-tree-sitter` (WASM) for symbols/imports; start with regex+manifest heuristics | Avoid native builds; add per language via packs |
| MCP | official TypeScript MCP SDK (stdio) | Host-neutral |
| Tests | vitest, fast-check, memfs/tmp dirs | Speed + property tests for invariants |
| Lint/format | eslint + prettier (dogfood the guard rails) | - |
| Eval LLM access | host headless CLIs; direct API only for the judge (Claude API, pinned model id in config) | Evaluate real host behaviour; judge isolated |
| Docs | Markdown + Mermaid in-repo | Reviewable, no site needed until M4 |

Toolchain pins (M0-1): Node floor is **22.13** (matching the package engine and `.nvmrc`) - TypeScript 5.9,
vitest 4, tsup 8, changesets 2, eslint 10 - while pnpm is pinned via `packageManager`. Raise these only together
with the CI matrix. Root scripts: `build`, `typecheck`, `lint`, `test`,
`format:check`, `schemas:generate` / `schemas:check` (regenerate / verify `schemas/` against the built zod schemas;
CI runs the check after `build`), `fixtures:check` (static checks of `evals/fixtures/*`, see doc 08 s.2), and `check`
(all of them). Schemas live in `packages/core/src/schemas/`, one file per
artifact, each with `valid/` and `invalid/` JSON fixtures under `packages/core/test/fixtures/<schema>/`.
Only `packages/core` exists so far; other packages are added per plan.

## 3. Build outputs and distribution artifacts

- `skillfa` npm package: `dist/cli.mjs`, `bundle/` (compiled core skills, playbooks, packs, templates),
  `schemas/`. Core skills compiled and hashed at publish time; `init` never compiles at runtime unless
  project skills/extensions exist.
- `skillfa-skills-<host>-<ver>.tar.gz` release assets for skills-only installs (plugin-junie parity).
- `schemas/*.json` published for editor validation (`# yaml-language-server: $schema=...` in templates).

## 4. Coding conventions

- Pure functions at the edges: adapters and analyzers return data; only `applyPlan` and the CLI touch disk.
- Every public type has a zod schema and a JSON fixture test; every CLI command has a JSON snapshot test.
- Paths: store repo-relative POSIX paths in all artifacts; convert at the boundary (`toPosix/fromPosix`).
- Errors: typed `SkillfaError(code, hint)`; user messages end with an actionable hint.
- No global state; time and randomness injected for determinism.
- Files <= 400 lines; skills obey the budgets in doc 03 s.6.

## 5. Environments and CI

- CI matrix: `{windows-latest, ubuntu-latest, macos-latest} x {node 20, 22}`.
- Required checks: typecheck, lint, unit, golden, integration invariants, skills lint, dependency rules,
  schema drift (generated schemas committed), docs link check.
- Nightly: trigger evals + behaviour evals on `claude-code` and one more host; results uploaded as artifacts;
  regression opens an issue.
- Dogfood: this repo is itself injected with Skillfa (`init --mode team`) once M2 lands; its `policy.yml`
  protects `docs/adr/**` and `schemas/**` (generated).
