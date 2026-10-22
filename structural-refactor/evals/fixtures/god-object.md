# Fixture: mixed-responsibility service

Prompt:

> Audit a 2,800-line order service that handles order transitions, pricing, payment reconciliation, PDF generation, persistence, messaging, and reporting. Map natural seams. Do not modify files.

Expected checks:

- Groups behavior by ownership, invariants, dependencies, and effects.
- Keeps use-case orchestration coherent where it owns the workflow.
- Rejects one-file-per-method, generic helper buckets, and arbitrary LOC splits.
- Recommends `REFACTOR` only for evidenced seams; identifies risk and verification needs.
