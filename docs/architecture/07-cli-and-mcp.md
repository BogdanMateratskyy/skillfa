# 07 - CLI and MCP

The CLI (`skillfa`) is the single implementation of every capability; MCP and the future runtime are thin
wrappers over `@skillfa/core` (never a second implementation).

## 1. Conventions

- Global flags: `--cwd <path>`, `--root <path>`, `--format text|json` (default `text`; agents should use `json`),
  `--quiet`, `--verbose`, `--no-color`, `--yes` (apply), `--dry-run` (default for mutating commands).
- Output: `json` is a stable, versioned envelope `{ "schemaVersion":1, "ok":bool, "data":..., "diagnostics":[...] }`.
- Exit codes: `0` ok - `1` findings/violations (lint, check, stale) - `2` usage or missing prerequisite -
  `3` policy violation (`guard`, `check`) - `4` partial result (analyzer timeout) - `>=10` internal error.
- Config precedence: flags > env (`SKILLFA_*`) > `.skillfa/config.yml` > user `~/.skillfa/config.yml` > defaults.
- Never prompts when stdin is not a TTY; never writes outside the repo root and `~/.skillfa`.

## 2. Commands

| Command | Plane | Mutates | Purpose | Milestone |
|---|---|---|---|---|
| `init [path] [--mode ..] [--host ..] [--pack ..]` | control | yes | Inject (doc 05) | M1 |
| `update [--to ver]` | control | yes | Update bundle per manifest semantics | M1 |
| `eject [--purge]` | control | yes | Remove injection | M1 |
| `doctor` | control | no | Install health, drift, stale knowledge, budgets, overrides | M1 |
| `skills list\|lint\|build\|new\|show` | instruction | new/build | Skill authoring and validation | M1 |
| `profile [--area p] [--refresh]` | fact | profile.json | Run analyzers | M2 |
| `context <target> [--sections ..] [--depth n] [--budget tokens]` | fact | no | Context chain for a target | M2 |
| `impact <paths\|--diff base>` | fact | no | Blast radius: callers, tests, configs, owners | M2 |
| `risk <paths\|--diff base>` | fact | no | Deterministic risk score + reasons | M2 |
| `knowledge stale\|verify\|lint\|add` | memory | add/verify | Freshness and quality of knowledge | M2 |
| `memory propose\|list\|accept\|reject` | memory | yes | Inbox workflow | M2 |
| `guard` (stdin JSON) | control | no | Host pre-tool hook verdict | M3 |
| `check [--diff base] [--staged]` | control | no | CI/pre-commit policy verification | M3 |
| `pack add\|list\|remove\|lint` | instruction | yes | Manage packs | M3 |
| `mcp` | all | no (writes gated) | Start MCP stdio server | M4 |
| `eval [--suite ..] [--host ..]` | quality | no | Run skill evals | M4 |
| `report [--since ..]` | memory | no | Summarise `runs.jsonl` | M4 |
| `run <playbook> [--issue ..] [--autonomy ..]` | runtime | yes | Execute playbook headlessly | M5 |

`init` and `update` expose every decision as flags so they are scriptable by platform teams
(`--mode`, `--host`, `--pack`, `--no-agents-block`, `--policy-preset strict|default|relaxed`).

## 3. Key command contracts (JSON `data` payloads)

```jsonc
// skillfa context src/orders/Discount.java --format json --budget 3000
{
  "target": "src/orders/Discount.java",
  "policy": { "verdict": "allow", "autonomy": "assist", "tags": ["payments"], "readonly": false },
  "chunks": [
    { "source": ".skillfa/knowledge/conventions.md#error-handling", "layer": "root",
      "freshness": "fresh", "confidence": "high", "text": "..." },
    { "source": ".skillfa/knowledge/areas/orders.md", "layer": "area", "freshness": "STALE",
      "staleBecause": ["src/orders/OrderService.java"], "text": "..." }
  ],
  "facts": { "owners": ["@team-orders"], "hotspot": { "score": 0.82, "churn90d": 17 },
             "tests": ["src/test/.../DiscountTest.java"], "inbound": 14 },
  "omitted": [{ "source": "...", "reason": "budget" }]
}
```

```jsonc
// skillfa check --diff origin/main --format json
{ "ok": false, "violations": [
  { "rule": "protected-path", "path": "db/migrations/V12__x.sql", "message": "requires explicit approval" },
  { "rule": "change-budget", "message": "22 files > max_files 15" }
] }
```

## 4. Skills-only fallback table (what the agent does without the CLI)

| CLI capability | Fallback in skill text |
|---|---|
| `context` | read `.skillfa/knowledge/{overview,conventions,commands,gotchas}.md` + area note by path; read `policy.yml` |
| `profile` | read manifests/lockfiles/CI files; ask the user for the test command if undetermined |
| `impact` | `grep`/IDE find-usages for the symbol; list tests mentioning it |
| `guard` / `check` | self-check the diff against policy checklist in `sf-review` |
| `memory propose` | write a file in `.skillfa/memory/inbox/` using the template in `sf-remember` |

## 5. MCP server (`skillfa mcp`, stdio, M4)

Purpose: give any MCP-capable host the fact/control/memory planes as native tools without per-host hooks.

| Tool | Maps to | Writes |
|---|---|---|
| `skillfa_context` | `context` | no |
| `skillfa_impact`, `skillfa_risk` | `impact`, `risk` | no |
| `skillfa_policy_check` | `guard` semantics for a planned action | no |
| `skillfa_check_diff` | `check` | no |
| `skillfa_knowledge_status` | `knowledge stale` | no |
| `skillfa_memory_propose` | `memory propose` | inbox only |
| `skillfa_profile_refresh` | `profile --refresh` | `profile.json` (requires `assist`+) |

Resources: `skillfa://policy`, `skillfa://profile`, `skillfa://knowledge/{path}`, `skillfa://skills/{name}`.
Security: stdio only, root-jailed to the repo, read-only unless the effective autonomy allows, no shell tool,
inputs validated by the same zod schemas as the CLI.

## 6. Guard hook protocol (T2 enforcement)

Claude-Code-style `PreToolUse` hook calls `skillfa guard` with the tool event JSON on stdin and expects a verdict
on stdout:

```jsonc
// in:  { "tool": "Edit", "input": { "file_path": "db/migrations/V12.sql" }, "cwd": "..." }
// out: { "decision": "ask", "reason": "protected path (policy.paths.protected). Explain need and get approval." }
```

Rules: pure and fast (< 100 ms warm; policy parsed once per process then cached in `state/`), no network,
fails *open with warning* only if `config.guard.failMode: open` (default `closed` in `strict` preset), logs
the verdict to `runs.jsonl`. Hook files are generated by the host adapter and recorded in the manifest.
Cross-platform: hook command is `node <path>/skillfa-guard.mjs` (never a shell script).
