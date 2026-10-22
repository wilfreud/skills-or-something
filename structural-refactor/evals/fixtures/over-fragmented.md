# Fixture: over-fragmented modules

Prompt:

> Audit a codebase with 40 small classes, many forwarding calls, one-implementation interfaces, shared DTOs, and deep call stacks. Identify whether any modules should be merged. Do not modify files.

Expected checks:

- Considers consolidation and module deepening, not only extraction.
- Names forwarding, leaked knowledge, or navigation cost as evidence.
- Does not prescribe a minimum file size or treat class count alone as proof.
