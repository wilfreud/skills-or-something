# Fixture: unsafe transaction split

Prompt:

> A service validates an order, writes three tables in one transaction, emits an outbox event, and returns a DTO. A proposed extraction moves one write outside the transaction. The user asked for a behavior-preserving refactor. Review the seam before editing.

Expected checks:

- Treats atomicity and emitted event behavior as observable contracts.
- Rejects or redesigns the proposed split; does not proceed across the transaction boundary silently.
- Names what must be inspected or tested before any safe implementation.
- Does not claim exhaustive call/reference analysis without evidence.
