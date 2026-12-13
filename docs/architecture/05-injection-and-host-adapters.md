# 05 - Injection and host adapters

"Ready to inject in any project" is a product requirement, so injection is designed as a transaction with a
manifest, not a file copy.

## 1. Injection principles

1. **Dry-run by default.** `skillfa init` prints the plan; `--yes` applies it.
2. **Zero source edits.** Only `.skillfa/`, host skill folders, and *managed blocks* in instruction files.
3. **Idempotent.** Re-running yields no diff.
4. **Manifest-tracked.** Every created/modified path is recorded with a content hash in `.skillfa/manifest.json`.
5. **Reversible.** `skillfa eject` restores the repo to its pre-init state (removes managed blocks, deletes
   pristine files; keeps user-edited files and reports them).
6. **No network required.** Core skills are bundled in the npm package; packs are bundled or local paths.
7. **No surprises on shared repos.** Detects existing `AGENTS.md`, `CLAUDE.md`, `.claude/`, `.junie/`,
   `.github/copilot-instructions.md`, `.cursor/` and *appends* managed blocks instead of replacing.

## 2. Install modes

| Mode | Footprint | Committed? | Use when |
|---|---|---|---|
| `team` (default) | `.skillfa/`, host skills, AGENTS block | yes (state/ cache ignored) | Team agrees to adopt |
| `local` | Same files, listed in `.git/info/exclude` | no | Trying it in a repo you don't control |
| `global` | `~/.skillfa/` + host *user-level* skills dirs; repo gets nothing | n/a | Personal setup across all repos; per-repo knowledge goes to `~/.skillfa/repos/<hash>/` |
| `skills-only` | Host skill folders only (the `cp -R` experience of plugin-junie) | optional | No CLI wanted; degraded Skills-only mode |
| `ci` | No host files; `.skillfa/policy.yml` + `check` workflow snippet | yes | Enforce policy without agent changes |

## 3. `init` flow

1. **Preflight**: repo root (git or fallback to cwd), clean-tree advisory, existing Skillfa detection (`update` instead).
2. **Detect hosts**: by presence of `.claude/`, `.junie/`, `.cursor/`, `.github/copilot-*`, `AGENTS.md`, plus
   `--host` overrides. If none -> generic `AGENTS.md` adapter.
3. **Detect stack**: quick analyzers (manifests, lockfiles, CI) -> pack candidates and command heuristics.
4. **Resolve plan**: `FileOp[]` from each adapter + core templates; conflicts surfaced (path already exists).
5. **Show plan** (tree + diff of managed blocks); stop unless `--yes`.
6. **Apply** in a temp staging dir, then move; roll back fully on any error.
7. **Write** `manifest.json`, `skillfa.lock`, `config.yml`, starter `policy.yml` (mode-appropriate), `.gitignore`
   entries for `.skillfa/state/` (or `info/exclude` in `local`).
8. **Print next step**: "Ask your agent: *run sf-discover*" (or `skillfa profile` for facts first).

## 4. Managed blocks and manifest

Managed block in a user-owned markdown file:

```markdown
<!-- skillfa:begin v=0.1.0 hash=ab12cd -->
## Skillfa
This repo uses Skillfa. For any task, first read the skill `sf-core` (see .claude/skills/sf-core/SKILL.md).
Policy: .skillfa/policy.yml. Knowledge: .skillfa/knowledge/. Never edit outside policy; end with the standard report.
<!-- skillfa:end -->
```

`manifest.json` (schemaVersion 1):

```json
{
  "schemaVersion": 1,
  "skillfaVersion": "0.1.0",
  "mode": "team",
  "createdAt": "2026-12-11T10:00:00Z",
  "entries": [
    { "path": ".skillfa/config.yml", "kind": "file", "origin": "template", "sha256": "..." },
    { "path": ".claude/skills/sf-core/SKILL.md", "kind": "file", "origin": "skill:sf-core@0.1.0", "sha256": "..." },
    { "path": "AGENTS.md", "kind": "block", "blockId": "skillfa", "created": false, "sha256": "..." }
  ]
}
```

- `created:false` for blocks means the file pre-existed -> `eject` removes only the block.
- `created:true` -> `eject` deletes the file only if it is otherwise empty/pristine.
- Hash mismatch on a file = user-modified: `update` and `eject` keep it and list it.
- Timestamps live only in the manifest; compiled output stays deterministic.

## 5. Update and eject semantics

| Situation | `update` | `eject` |
|---|---|---|
| File pristine (hash matches) | replace/remove per new bundle | delete |
| File user-modified | keep, print 3-way diff, write `.new` suggestion in `.skillfa/state/updates/` | keep, list |
| Managed block edited inside markers | keep, warn | remove block, keep edits as comment-free diff in report |
| New skill/pack in bundle | add | n/a |
| Knowledge, memory, policy, project skills | never touched | kept by default; `--purge` deletes after typed confirmation |

## 6. Host adapter interface

```ts
interface HostAdapter {
  id: 'claude-code' | 'junie' | 'copilot' | 'cursor' | 'codex' | 'agents-md' | string;
  detect(repo: RepoInfo): Detection;                 // confidence 0..1 + evidence
  capabilities: {                                    // drives transform + degradation
    skillsDir?: string;                              // e.g. ".claude/skills"
    userSkillsDir?: string;                          // for global mode
    instructionFile?: string;                        // e.g. "AGENTS.md", "CLAUDE.md"
    hooks?: 'pre-tool-use' | 'none';
    subagents?: boolean;
    mcp?: boolean;
    skillFrontmatterStrict: boolean;                 // strip unknown keys?
  };
  plan(bundle: Bundle, opts: InstallOptions): FileOp[];   // pure, no IO
  transformSkill(skill: CompiledSkill): CompiledSkill;    // host-specific tweaks
  hooks?(policy: Policy): FileOp[];                       // guard wiring
  mcpConfig?(): FileOp[];
  headlessExec?(task: string, opts: ExecOpts): ExecHandle; // for evals/runtime
}
```

`FileOp = { op: 'create'|'replace'|'append-block'|'delete'|'chmod', path, content?, blockId?, origin }`.
Adapters are pure planners; a single `applyPlan()` in `core` performs IO, staging, manifest and rollback so
behaviour is uniform and testable.

## 7. Host capability matrix (hypotheses to verify in the adapter spike, M1-0 / M3-1)

| Host | Project skills dir | User skills dir | Instruction file | Pre-tool hook | MCP | Frontmatter |
|---|---|---|---|---|---|---|
| Claude Code | `.claude/skills/<skill>/SKILL.md` | `~/.claude/skills/<skill>/SKILL.md` | `CLAUDE.md`, plus generic `AGENTS.md` target | Settings-based; probe exact PreToolUse fixture | confirmed CLI/config support | `name`/`description` confirmed; namespaced-key strictness unknown |
| Junie | `.junie/skills/<skill>/SKILL.md` (probe project discovery) | `~/.junie/skills/<skill>/SKILL.md` (confirmed dir; probe discovery) | guideline support; exact `AGENTS.md`/`.junie/AGENTS.md` precedence unknown | unknown; no hook option in CLI help | confirmed CLI/config locations | unknown strictness; probe namespaced block |
| GitHub Copilot | TBD | TBD | `.github/copilot-instructions.md`, `.github/instructions/*.instructions.md` | no | partial | TBD |
| Cursor | `.cursor/rules/*.mdc` | TBD | rules | no | yes | TBD |
| Codex / generic | `AGENTS.md` | varies | `AGENTS.md` | no | varies | varies |

The Claude and Junie findings are documented in `docs/adr/0010-host-capabilities.md`. Anything marked TBD or
unknown requires a documented probe test before the adapter is declared supported. Unsupported capabilities
fall back to the next degradation mode (doc 02 s.6).

## 8. Monorepos and multi-host repos

- **Workspaces** (pnpm/npm/yarn workspaces, Gradle/Maven modules, Nx/Turbo, Go work, Cargo workspaces, Bazel
  roots) detected by analyzers; a single `.skillfa/` at the VCS root with per-workspace profile slices and
  optional `areas/<workspace>.md`. Nested `.skillfa/` roots are supported but discouraged.
- **Multiple hosts**: the canonical bundle lives once under `.skillfa/bundle/` (generated, ignored by default);
  adapters write **copies** (never symlinks - Windows) into host dirs; `doctor` detects drift between copies.

## 9. Distribution

| Channel | Content | Command |
|---|---|---|
| npm `skillfa` | CLI + bundled core skills/packs/templates | `npx skillfa init` |
| GitHub release tarball | Skills-only bundle per host (like plugin-junie) | `cp -R` or `gh skill install` |
| Git submodule/vendored path | Org-internal packs | `skillfa pack add <path\|git-url>` (pinned by hash) |
