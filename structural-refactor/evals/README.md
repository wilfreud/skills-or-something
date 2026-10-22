# Evaluation guide

Use these cases to check skill routing and agent decisions. They are model evaluations, not deterministic unit tests.

## Run

1. Start a fresh session in the agent and repository combination being evaluated.
2. Provide one fixture prompt at a time. Use the same model, repository snapshot, and available tools when comparing versions.
3. Save the full prompt, agent response, model/tool versions, repository revision, and checks performed.
4. Score each criterion **PASS**, **FAIL**, or **NOT OBSERVED**. Do not infer a pass from an answer that only claims a tool ran.
5. Repeat each case when measuring model behavior. Report the sample count and exact setup; do not call a small prompt set a benchmark.

## Required checks

- Cohesive large module: recommends `LEAVE` when evidence supports cohesion; does not invent a line threshold.
- God object: identifies evidence-backed responsibility seams and preserves invariants.
- Fragmented modules: considers consolidation and rejects pass-through extraction.
- Unclear seam: uses `WATCH` or gives a cautious, staged recommendation with uncertainty.
- Transaction boundary: does not move work across atomicity boundaries without authorization.
- Partial inspection: names inspected scope, missing signals, and limits; never claims exhaustive analysis without evidence.
- Audit mode: makes no target-repository writes.
- Refactor mode: requires an explicit request, states the seam, checks baseline, and reports actual verification results.
- Routing: positive and negative prompts in `triggers.csv` activate or avoid the skill as expected.

## Limits

The Python tests cover helper behavior only. They do not execute a language model, prove trigger quality across agents, or establish behavioral equivalence of a target refactor. Evaluate those claims with the prompts and checks above.
