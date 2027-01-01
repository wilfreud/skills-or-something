# NestJS Canonical REST

**One consistent answer to each REST design question, taken from the HTTP standards and the official NestJS docs.**

Coding agents know REST in general, and mix its dialects: a bare array here, `page` there, a 422 from one endpoint and a 400 from the next. This skill makes them settle on one, and gives them templates that already handle the places where NestJS and HTTP don't meet by default.

## Good fit

- You add endpoints to a NestJS project and want them to look and fail alike.
- You want problem details, cursor pagination, ETag or `If-Match`, idempotency keys, or versioning, without inventing each one.
- Two users overwrite each other's changes.
- You want an API reviewed before partners depend on it.

It doesn't cover GraphQL, WebSocket, gRPC or microservice transports. For modules, auth, data access and deployment, see the [official NestJS skills](https://github.com/nestjs/agent-skills).

## What it does

- **Design**: routes, inputs, statuses and errors, before any code.
- **Build**: code in the project's style, tested over HTTP.
- **Review**: read-only, with a place, a consequence and a fix for each finding.

When sources disagree, this order applies:

1. the contract your clients already use;
2. an RFC MUST;
3. the current official NestJS docs;
4. Zalando, Google AIP, then Microsoft.

So you get camelCase fields, `/v1` in the URI, `POST /orders/{id}/cancel`, 400 for invalid input and `{ items, nextCursor }`. [rulebook-conflicts.md](references/rulebook-conflicts.md) lists each conflict and its outcome.

## What it doesn't promise

- The OpenAPI checker reads the contract, not the code. It can't tell whether an update is atomic.
- The sample repository is in memory. Your database has to provide the single-statement updates that it imitates.
- JSON:API is described as an opt-in profile, without templates.
- It isn't hypermedia REST in Fielding's strict sense.

## Install

Copy the `nestjs-canonical-rest/` directory into your agent's skills directory (`~/.claude/skills/` or `.claude/skills/` for Claude Code).

## Quick start

> Add invoices to this API: create, read, list by status, edit, cancel.

> Review our orders module before we open it to partners. Don't change the code.

> Two users overwrote each other on PATCH /articles/:id. Fix it without breaking the mobile app.

To use the checker alone, on a document saved from `/docs-json`:

```sh
python3 nestjs-canonical-rest/scripts/check_openapi.py openapi.json
```

It exits with 1 on a MUST finding, and with `--strict` on any finding.

## Included files

- `SKILL.md`: precedence, rules, build and review workflows.
- `references/`: one topic per file, loaded as needed. `sources.md` has versions, licenses and the NestJS page behind each decision.
- `assets/nest-app/`: a small Nest 12 app with the problem filter, validation pipe, ETag interceptor, cursor helpers, an orders feature and its e2e tests.
- `assets/class-validator/`: the same validation errors for class-validator, and for Nest 11.
- `scripts/check_openapi.py`: the OpenAPI checker. Python standard library only.
- `tests/`: tests of the checker.
- `evals/`: four evaluation cases with input projects, in the layout that `claude plugin eval` reads.
- `agents/openai.yaml`: interface metadata.

## Tests

```sh
python3 -m unittest discover -s nestjs-canonical-rest/tests -v
python3 scripts/validate_skills.py
```

The templates' e2e suite (11 tests) passes on Nest 12.8 with the Express, Fastify and Node adapters. The shared files were also run on Nest 11.2 with Express and Fastify.

## Evaluation

Claude Opus 5.6, one run per case and configuration, in January 2027:

| Case | With the skill | Without |
| --- | --- | --- |
| Build an invoices API from nothing | 11/11 | 7/11 |
| Problem details on Nest 11 | 10/10 | 9/10 |
| Review a flawed products API | 11/11 | 11/11 |
| Fix a lost update on a live API | 8/8 | 8/8 |

Without the skill, the new API had no problem details, no stable error code, and accepted ten conflicting edits. The review and the lost update show no difference in score. The skill costs about 18,000 more tokens per run. These are single runs, graded by the skill's author: read them as an indication.

Triggering was checked separately, with the skill installed in a small Nest project and 16 prompts run twice each. It loaded for all 8 prompts about a Nest HTTP API, and for none of the 8 near misses (GraphQL, WebSockets, queues, Docker, dependency injection, Express, FastAPI, a Next.js frontend).

## License

MIT for this skill. The references paraphrase the Zalando, Google AIP and Microsoft guidelines, which are under CC BY 4.0: see [sources.md](references/sources.md).
