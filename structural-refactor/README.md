# Structural Refactor

**Find the code boundaries that make change expensive. Refactor only when evidence shows a safer, clearer seam.**

Structural Refactor helps coding agents inspect large, tangled, or over-fragmented codebases and produce an evidence-backed plan. When asked to implement, it guides small behavior-preserving steps and repository-native verification.

## Good fit

- A service or module keeps collecting unrelated responsibilities.
- A small change touches many files or crosses unclear ownership boundaries.
- A codebase has many pass-through layers, cycles, or shared state.
- A large module may be cohesive, and the team needs a reasoned keep-or-split decision.

## What it does

- Maps responsibilities, invariants, effects, dependencies, and change patterns.
- Combines source inspection with optional deterministic inventory and Git co-change signals.
- Classifies candidates as `LEAVE`, `WATCH`, or `REFACTOR`, with risk and confidence.
- Produces a scoped report, proposed topology, rejected splits, and staged verification plan.
- Supports read-only audit by default and explicit behavior-preserving refactor work.

## What it does not promise

- It does not refactor from LOC, file count, or complexity signals alone.
- It does not claim exhaustive dependency discovery when reflection, dynamic loading, generated code, or external callers limit inspection.
- It cannot guarantee behavioral equivalence when the target has no adequate tests or observable contract.
- Its Python helpers are triage tools, not semantic analyzers or architecture proofs.

## Install

Copy the `structural-refactor/` directory into the skills directory supported by your agent. It uses the open `SKILL.md` format and has no third-party Python dependencies. Git history is optional.

## Quick start

Ask your agent: **“Audit this repository for structural hotspots. Do not change code. Tell me what to leave alone, what to watch, and what to refactor.”**

For implementation, name the target and explicitly request the refactor. The skill preserves the target's existing contracts and uses its declared verification commands.

## Included files

- `SKILL.md`: routing, audit workflow, decisions, and refactor safeguards.
- `references/`: detailed signal, decision, and implementation guidance loaded as needed.
- `scripts/`: optional Python 3 triage helpers; Git is required only by `git_coupling.py`.
- `evals/`: routing cases, behavior scenarios, reproducible eval prompts, and helper tests.
- `tests/`: standard-library tests for helper behavior and edge cases.

Run helper tests from the repository root:

```sh
python3 -m unittest discover -s structural-refactor/tests -v
```

Run the repository skill validator when PyYAML is installed:

```sh
python3 scripts/validate_skills.py
```

LLM judgment scenarios require running the same prompts through the chosen agent and checking the documented rubric. The helper tests do not claim to validate model quality.

## License

MIT. See the included `LICENSE` file.
