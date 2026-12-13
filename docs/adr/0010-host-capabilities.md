# ADR 0010 - Claude Code and Junie host capabilities

- Status: accepted - 2026-12-13
- Context: M1 needs to choose project/user skill locations, instruction-file targets, hook and MCP behavior,
  and frontmatter transforms before adapter code starts. M0-4 requires the Claude Code and Junie findings to be
  recorded and unresolved probes to remain visible.
- Decision:
  - Claude Code is the reference adapter. Project skills live below `.claude/skills/`; user skills live below
    `~/.claude/skills/`. `CLAUDE.md` is the primary instruction file, with `AGENTS.md` retained as the generic
    managed-instruction target.
  - Junie is the second adapter. The project skill convention is `.junie/skills/<skill>/SKILL.md` and the
    user-level convention is `~/.junie/skills/<skill>/SKILL.md`, but both should remain configurable by the Junie
    CLI locations rather than assumed when uncertain.
  - Skillfa emits Agent Skills-style `name` and `description` frontmatter for native host routing. Namespaced
    `skillfa:` metadata is stripped or translated by host adapters unless a probe proves native support.
  - Missing or unverified capabilities degrade to instructions plus Skills-only behavior. Hooks are not assumed
    for Junie. MCP and hooks are accelerators, never skill dependencies.
- Evidence:
  - Claude Code `2.1.216` exposes skills beneath `~/.claude/skills/` in this environment, with
    `~/.claude/skills/<name>/SKILL.md` containing `name` and `description` frontmatter.
  - Claude CLI exposes `--mcp-config`, `--strict-mcp-config`, `claude mcp`, and settings sources. It exposes hook
    lifecycle events and settings but no conclusive local project hook fixture was available in this spike.
  - Junie `26.10.27 (3893.6)` exposes `--skill-location`, `--skill-default-locations`,
    `--extensions-default-location`, `--mcp-location`, `--mcp-default-locations`, and
    `--guidelines-filename`. `~/.junie/skills/` contains project-independent sample skills in this environment.
  - The local Junie installation exposes MCP configuration locations and skill locations, but not a pre-tool hook
    command or hook lifecycle in the CLI help.
- Unknowns and required probes:
  - Claude: confirm project skill discovery, `AGENTS.md` as an instruction source, namespaced-frontmatter
    strictness, PreToolUse settings shape, and project/user skill precedence.
  - Junie: confirm project skill discovery in `.junie/skills/`, exact project instruction filename/precedence,
    whether Junie merges or replaces configured guideline files, MCP config format, and namespaced-frontmatter
    strictness.
  - Both: confirm hook availability in headless/CI mode, skill frontmatter unknown-key handling, and whether
    user-level skill directories can be written safely by `global` mode.
- Consequences: adapter interfaces keep every capability optional. Claude is implemented first and Junie is
  conservative: copy canonical skill files only after the project/user locations are confirmed, write
  instructions through managed blocks, and document CLI-only fallback behavior.

- Alternatives:
  - Implement both hosts from undocumented assumptions: faster initially, but creates untestable path and
    frontmatter drift across versions.
  - Wait for IDE/plugin APIs: delays M1 and ignores the working CLI/skills surfaces already available.
- Related: ADR 0001, ADR 0003, ADR 0004.
