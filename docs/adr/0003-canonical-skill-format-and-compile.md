# ADR 0003 - Canonical skill format (Agent Skills + `skillfa:` block), compiled per host, with partials

- Status: accepted - 2026-12-11
- Context: plugin-junie copy-pastes ~40 lines of shared protocol into 14 skills (about a third of every file,
  re-read on each trigger) and is "generated, do not edit". Hosts differ in skill locations and frontmatter strictness.
- Decision:
  1. Author skills once in `SKILL.md` (frontmatter + markdown) with a namespaced `skillfa:` metadata block.
  2. Share protocol through compile-time **partials** (`{{> preflight}}`) kept to a few lines, plus a single
     `sf-core` protocol skill; large detail lives in on-demand `references/`.
  3. A compiler validates/lints (hard token and line budgets) and emits a hashed canonical bundle; host adapters
     transform it (strip metadata, rename dirs, convert to rules).
  4. Customisation is by **extension slots** and packs, not forks.
- Alternatives: runtime includes (hosts don't support), hand-maintained duplicates (drift), single mega-skill
  (poor routing, context waste).
- Consequences: need a compiler and golden tests; output is deterministic and diffable; skills stay small and
  budget-enforced; project customisation survives core updates.
