# ADR 0004 - Reversible injection: `.skillfa/` + manifest + managed blocks + install modes

- Status: accepted - 2026-12-11
- Context: Brownfield repos belong to teams that may not welcome tooling. "Ready to inject in any project"
  requires near-zero risk and an exit.
- Decision: All state lives in `.skillfa/` plus adapter outputs. Writes happen via one `applyPlan()` that stages,
  records every path and hash in `manifest.json`, and rolls back on failure. Shared files receive only
  marker-delimited managed blocks. Modes: `team`, `local` (git-excluded), `global`, `skills-only`, `ci`.
  `init` is dry-run by default and never edits source files; `eject` reverses the manifest.
- Alternatives: copy files with no ledger (plugin-junie style) - not reversible or updatable; global-only
  install - no per-repo knowledge/policy; git submodule - heavy for adopters.
- Consequences: update/eject semantics with 3-way hash logic must be built and heavily tested (property tests:
  `init;eject` = clean tree; `init;init` = no diff); Windows copies instead of symlinks.
