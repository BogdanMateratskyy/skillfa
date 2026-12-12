# ADR 0002 - TypeScript on Node 22+, pnpm monorepo

- Status: accepted (revisit if Q1 in open-questions changes) - 2026-12-11
- Context: The tool must be injectable with one command on any developer machine (Windows 11 is the owner's
  platform) and must ship a hook binary that starts fast. Targets are JVM, .NET, Python and JS repos, so we
  cannot assume the target's toolchain.
- Decision: TypeScript (strict, ESM) on Node >= 22.13, pnpm workspaces, tsup bundles, zod schemas.
- Alternatives:
  - *Go*: single static binary, excellent startup, no Node needed. Rejected for v1: weaker markdown/YAML/MCP
    ecosystem and slower iteration on schemas; can be revisited for a `guard`-only binary.
  - *Java/Spring AI*: matches the owner's skills, but JVM startup and install friction are poor for per-edit hooks
    and `npx`-style injection.
  - *Python*: ubiquitous but packaging/Windows friction (`pipx`), slower hook startup.
- Consequences: Node becomes a soft prerequisite (skills-only mode needs none); a bundled `dist/cli.mjs` keeps
  `guard` cold start low; a future Go `guard` binary stays possible because the guard protocol is JSON-over-stdio.
