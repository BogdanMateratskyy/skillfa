# ADR 0009 - Defer a standalone runtime; ship MCP before an agent loop

- Status: accepted - 2026-12-11
- Context: "Behaves like an agent" could mean building our own loop (Agent SDK) or shaping existing hosts. Users
  already pay for and trust their host; an own runtime duplicates tooling, auth and UX.
- Decision: M1-M4 reuse the host's loop. M4 adds an MCP server so any MCP host gets facts/policy/memory as native
  tools. M5 adds `skillfa run <playbook>` (headless, CI-oriented) built on the same core and MCP tools, executing
  the same declarative playbooks.
- Alternatives: runtime first (large scope, no value until it matches hosts' UX); never build a runtime (no
  autonomous CI use cases such as issue-to-PR).
- Consequences: playbooks and the report schema must be machine-readable from day one so M5 is an executor, not
  a rewrite; evals use host headless modes until the runtime exists.
