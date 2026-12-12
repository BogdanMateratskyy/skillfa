# ADR 0001 - Skills-first; the CLI is an accelerator, not a dependency

- Status: accepted - 2026-12-11
- Context: `plugin-junie` shows that markdown skills plus a CLI work well, but it hard-gates skills on a
  methodology (`.specdd/bootstrap.md`) and treats the CLI as the preferred, sometimes expected, path. Skillfa must
  inject into arbitrary repos and hosts, many of which cannot run our tools or hooks.
- Decision: Behaviour is defined by skills (instruction plane). Tools (CLI/MCP/hooks) provide facts, control and
  memory but every skill must carry a documented CLI-less fallback; `skillfa.requires.cli: required` fails lint.
- Alternatives:
  - *CLI-centric agent* (skills thin, logic in code): brittle across hosts, hides behaviour from reviewers.
  - *Skills only, no tooling*: no enforcement, wasteful re-derivation of facts, no freshness tracking.
- Consequences: three degradation modes to test (Full/CLI/Skills-only); skills are slightly longer (fallbacks);
  host-agnostic reach; the CLI can evolve without breaking installed skills.

- Related: ADR 0007 (facts from tools), ADR 0009 (runtime deferred).
