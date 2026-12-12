# AGENTS.md - working on Skillfa itself

Skillfa is a skill-driven agent kit that is injected into other repositories. This repo is its source.

## Read first
1. `README.md`, then `docs/architecture/01..04`.
2. `docs/roadmap/implementation-plan.md` - find the current milestone and pick the next unchecked work item.
3. The ADR for any area you touch (`docs/adr/`). Do not contradict an ADR; supersede it with a new one.

## Rules
- Architecture docs are the contract. If code and docs disagree, fix one in the same change.
- Keep skills tool-agnostic and stack-agnostic. Stack specifics go in `packs/`, never in `skills/`.
- Never make the CLI a hard dependency of a skill: every skill needs a documented CLI-less fallback.
- Windows is a first-class platform: no bash-only scripts, normalize paths, tolerate CRLF, copy instead of symlink.
- `init`/`update`/`eject` must be idempotent and manifest-tracked; never touch user source files.
- Every new skill ships with trigger evals and at least one behavioural scenario (see doc 08).
- Do not add telemetry. Do not execute scripts shipped inside packs without the allowlist (see doc 08).

## Definition of done (any work item)
Code + unit tests + docs updated + acceptance criteria from the plan met + CI green on Windows, Linux, macOS.
