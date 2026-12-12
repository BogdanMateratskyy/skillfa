# ADR 0005 - Knowledge is evidence-backed, freshness-tracked and curated

- Status: accepted - 2026-12-11
- Context: Agent "memory" that is free-form rots and can be poisoned; hand-written AGENTS.md files go stale
  silently. SpecDD solves authority through authored specs, which brownfield repos do not have.
- Decision: Knowledge is markdown with frontmatter (`sources`, `verifiedAt`, `confidence`, `status`). Staleness is
  computed from git (`verifiedAt..HEAD` intersect `sources`). Agents write only **proposals** to an inbox;
  promotion requires evidence (human, or automatic at `auto` autonomy). Foreign conventions are linked, not copied.
- Alternatives: vector DB / opaque memory (not inspectable, not reviewable in PRs); no memory (every session
  starts cold); fully automatic writes (poisoning risk).
- Consequences: curation workflow and lint needed; context chunks carry freshness so skills can distrust stale
  data; knowledge diffs appear in PRs and get human review.
