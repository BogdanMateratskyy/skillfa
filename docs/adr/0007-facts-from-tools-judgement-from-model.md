# ADR 0007 - Deterministic facts come from analyzers; the model supplies judgement

- Status: accepted - 2026-12-11
- Context: LLMs waste tokens and make errors when rediscovering build commands, module graphs, churn or owners
  in every session, especially in large brownfield repos.
- Decision: Analyzers (pure, time-boxed, plugin interface, no network) produce a schema-validated
  `profile.json`; `context`, `impact` and `risk` serve slices of it. Skills instruct the model to *use* these
  facts, label anything it infers, and let the higher of tool-vs-model risk win.
- Alternatives: model-only discovery (costly, inconsistent); heavyweight static analysis per language up front
  (slow to build, narrow coverage).
- Consequences: start with cheap, language-agnostic heuristics (manifests, git history, globs); deepen per
  language through packs and optional tree-sitter; every fact needs provenance and a confidence level; analyzers
  need fixtures per stack.
