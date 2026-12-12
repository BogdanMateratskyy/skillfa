# ADR 0006 - Layered policy with three enforcement tiers

- Status: accepted - 2026-12-11
- Context: plugin-junie expresses write authority as prompt text derived from `.sdd` specs - advisory only. A
  brownfield agent needs boundaries it cannot talk itself out of, yet hosts differ in what they can enforce.
- Decision: A declarative `policy.yml` (paths: readonly/protected/writable, commands allow/ask/deny, secrets,
  change budget, frozen contracts, risk tags, autonomy) with deterministic evaluation (deny wins; most specific
  glob; unknown = ask). Enforced at T1 prompt (all hosts), T2 host pre-tool hook via `skillfa guard`, T3
  `skillfa check` in CI/pre-commit. Autonomy is capped by risk.
- Alternatives: prompt-only (bypassable, no audit); host-specific permission files only (not portable, no path
  semantics); force SpecDD adoption (violates "inject anywhere").
- Consequences: a policy engine in `core` with exhaustive tests; defaults must be safe and generated from the
  detected repo; policy changes are code-reviewed like any config; hooks need per-host adapters.
