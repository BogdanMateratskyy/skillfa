# ADR 0008 - Brownfield doctrine: characterize before change, mine rather than impose

- Status: accepted - 2026-12-11
- Context: The failure modes of agents in legacy code are breaking undocumented behaviour, reformatting
  everything, and "fixing" things that were not asked. Skillfa's differentiator must be safe change, not more
  generation.
- Decision: Skills encode ten rules (doc 04 s.4): learn first, mine conventions, characterize untested code before
  changing it, find seams, smallest reversible step, distrust docs over code, evidence or label, respect existing
  automation, freeze public contracts by default, leave the repo smarter. `policy.require` makes the first
  rules checkable; evals include trap fixtures for each.
- Alternatives: generic "be careful" prompting (unverifiable); mandating TDD/spec-first (imposes process on the
  host repo, contradicts "inject anywhere").
- Consequences: more steps per task (mitigated by risk-scaled gates and waivers); characterization recipes per
  stack live in packs; success is measured on seeded-trap fixtures rather than on generated-code volume.
