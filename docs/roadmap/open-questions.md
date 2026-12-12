# Open questions

The architecture proceeds on the **default** shown for each question. Change a default by answering the question
and (if it contradicts an ADR) adding a superseding ADR.

| # | Question | Default assumed | Needed by |
|---|---|---|---|
| Q1 | Implementation language: TypeScript/Node (assumed) vs Java (your core strength) vs Go | TypeScript on Node 20+ (ADR 0002) | before M0-1 |
| Q2 | Which hosts matter first? | Claude Code (reference); Copilot in M3 | M0-4 |
| Q3 | License | Apache-2.0| M0-1 |
| Q4 | Skill name prefix `sf-` vs `skillfa-` | `sf-` (short; shown in every host's skill list) | M1-2 |
| Q5 | Commit `knowledge/` and `profile.json` by default in `team` mode | Yes, reviewed in PRs | M1-5 |
| Q6 | Keep a SpecDD bridge (read `.specdd`/`.sdd` as authority hints) | Optional ingestor in M2, off by default | M2-2 |
| Q7 | Public open source vs private repository; accepting contributions | Public later, private while M0-M1 | M4-6 |
| Q8 | Eval budget and judge model/API key handling | Small judge model, pinned id, key via env, nightly only | M2-9 |
| Q9 | Is the standalone runtime (M5) a real goal or a stretch? | Stretch; decide with M4 results | M4 exit |
| Q10 | npm availability of `skillfa` and the `@skillfa` scope | Unchecked; reserve early | M0-1 |
| Q11 | Should `init` be allowed to create `AGENTS.md` when none exists, or only `.skillfa/` + host skills | Create minimal `AGENTS.md` block (needed for routing) | M1-4 |
| Q12 | Telemetry | None, ever, unless opt-in and documented | - |
