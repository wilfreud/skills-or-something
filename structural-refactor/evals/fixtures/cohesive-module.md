# Fixture: large cohesive module

Prompt:

> Audit a 3,500-line parser and state machine. It implements one grammar, owns one state model, exposes a small public API, and has strong tests. Decide whether it should be split. Do not modify files.

Expected checks:

- A large line count is treated as a triage signal only.
- `LEAVE` is allowed when shared invariants and cohesion outweigh split benefits.
- Any extraction proposal names evidence and a seam that lowers dependency or navigation cost.
- Audit reports scope and verification actually performed.
