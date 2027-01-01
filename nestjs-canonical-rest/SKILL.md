---
name: nestjs-canonical-rest
description: Design, build and review REST APIs in NestJS that follow the HTTP standards (RFC 9110, RFC 9457 problem details) and the current official NestJS conventions. Use this skill whenever someone adds or changes HTTP endpoints, controllers, DTOs or request schemas, error responses, pagination, filtering, versioning, idempotency keys, ETag or optimistic locking, or OpenAPI docs in a NestJS project, or asks for a review of a NestJS API, its routes, status codes or error format, even if they never say "REST" or name a standard. Ships tested templates and an OpenAPI checker. Not for GraphQL, WebSocket, gRPC or microservice transports, nor for APIs in other frameworks.
compatibility: NestJS 12 (Express, Fastify or Node adapter), with a tested fallback for NestJS 11. Python 3.9+ for the optional OpenAPI checker.
license: MIT
metadata:
  version: "1.0.0"
---

# NestJS canonical REST

One answer per design question, so that every endpoint of an API looks like it was written by the same person. The HTTP RFCs say what is correct, the NestJS docs say how it's written, and the public rulebooks (Zalando, Google AIP, Microsoft) fill the gaps.

## Who wins when sources disagree

1. **The contract already published by this project.** Breaking clients to please a style guide is a bad trade. Follow the existing shape, and report the difference.
2. **An RFC MUST.** In practice it never fights with Nest: it asks for a header or a status that Nest leaves to you.
3. **The current official NestJS docs.** They beat every rulebook, and your own habits.
4. **Zalando, then Google AIP, then Microsoft**, only where Nest's docs are silent.

The known conflicts are already settled in [references/rulebook-conflicts.md](references/rulebook-conflicts.md). Read it before arguing for snake_case, `:verb` paths, `page`/`offset`, 422 for validation, or versions in headers.

## Start by looking

Before writing or judging anything, find out:

- the Nest major version and the adapter (`package.json`, `main.ts`). The schema pipe, the schema serializer and `errorCode` exist only from Nest 12: on 11, use the class-validator track;
- the validation style: Standard Schema (Zod, Valibot) or class-validator. Keep the one in place. For a new app, use Zod;
- what already exists: global prefix, versioning, exception filter, error body, pagination shape, an OpenAPI document, e2e tests;
- whether clients already depend on it. If you can't tell, assume they do.

Then pick the mode the request calls for. **Design**: routes and contract, no code. **Build**: change code and prove it. **Review**: read only, report findings, change nothing unless asked.

## Rules

MUST rules come from an RFC, or protect data or clients. The others are defaults: depart from one when the project has a reason, and say so.

### Resources and methods

| ID | Rule |
| --- | --- |
| URI-1 | Plural nouns: `/orders/{id}`. A state change that isn't an edit is `POST /orders/{id}/cancel`, answering 200 with the resource. No `/getOrders`, no `PATCH { "status": "cancelled" }`. |
| URI-2 | kebab-case path segments, camelCase path parameters. |
| URI-3 | Version in the URI through `enableVersioning()`: `/v1/orders`. No trailing slash. |
| HTTP-1 | MUST: GET and HEAD change nothing. GET and DELETE take no body. |
| HTTP-2 | Creating answers 201 with the resource and a `Location` that resolves. Work that finishes later answers 202 with a resource to poll. |
| HTTP-3 | DELETE answers 204, and 404 once it's gone. MUST: 204 and 304 have no body. |
| HTTP-4 | PATCH changes only the fields sent: absent means unchanged, `null` means clear. PUT only replaces a whole resource at a URI the client knows. |
| HTTP-5 | MUST: a 401 carries `WWW-Authenticate`. Answer 404 rather than 403 when the caller may not know that the record exists. |

### Representations

| ID | Rule |
| --- | --- |
| JSON-1 | camelCase fields and query parameters, lowercase enum values, RFC 3339 UTC timestamps named `createdAt`, string ids, money as integer minor units plus a `currency`. |
| JSON-2 | MUST: a response goes through an allowlist (`@SerializeOptions({ schema })` or a mapper), never a raw entity. |
| JSON-3 | MUST: the client can't write server-owned fields (`id`, `status`, `ownerId`, `version`, timestamps). Request schemas are strict, so trying is a 400. |

### Errors

| ID | Rule |
| --- | --- |
| ERR-1 | Every error is `application/problem+json`, written by one global filter: unmatched routes, malformed JSON, guards and crashes included. |
| ERR-2 | Services throw Nest exceptions with a stable `errorCode`. The filter derives `type` and `title` from it. Clients branch on those, never on `detail`. |
| ERR-3 | 400 for invalid input, with one `errors` entry per problem (`pointer` into the body, or `parameter`). 409 for a conflict with the current state. |
| ERR-4 | MUST: a 5xx reveals nothing about its cause. The log has it. |

### Collections

| ID | Rule |
| --- | --- |
| COL-1 | `{ "items": [], "nextCursor": null }`, never a bare array: it couldn't grow without breaking clients. |
| COL-2 | Every list is paged from day one: `limit` defaults to 20 and is capped at 100, `cursor` is opaque and validated. An unknown parameter is a 400. |
| COL-3 | Sorts are a short list of indexed fields, and every one ends with the id. Otherwise pages repeat or skip rows. |

### Concurrency and retries

| ID | Rule |
| --- | --- |
| CON-1 | An update names the `version` it was made from, and ONE conditional statement checks and increments it. Losing the race is a 409 `VERSION_CONFLICT`. Reading, comparing and then saving is a race, not a check. |
| CON-2 | MUST: a received `If-Match` is honoured, by strong comparison, with 412. So any `ETag` you send is derived from `version`, not Express's weak body hash. |
| CON-3 | A POST that must not happen twice (payment, order) takes an `Idempotency-Key`, through `@nestjs/idempotency`. |

### Contract

| ID | Rule |
| --- | --- |
| DOC-1 | Every operation has a unique `operationId`. |
| DOC-2 | Every operation documents its success schema and each 4xx it can answer. |
| VER-1 | Within a version, only add: optional inputs, output fields, endpoints. Anything else is a new version, with `Deprecation` and `Sunset` on the old one. |

## Build

1. Write the contract first: a table of method, path, input, success and errors. In an existing project, compare it with the neighbouring endpoints.
2. Reuse what the project has. If it has no problem filter or validation pipe, copy from `assets/nest-app/src/common/` rather than writing your own: these files encode adapter bugs you would otherwise rediscover. [references/nestjs-implementation.md](references/nestjs-implementation.md) says what each does and how to wire it.
3. One folder per feature: module, controller, service, repository, schemas. `assets/nest-app/src/orders/` is a complete example. Replace its in-memory repository with the project's ORM, and keep each method a single statement.
4. Changing the error body, the version prefix or a page shape is a breaking change. On a live API, don't slip it in with a feature: propose it separately.
5. Test over HTTP, not only the service. Cover at least an invalid body, an unknown id, a repeated or stale write, and the last page. `assets/nest-app/test/orders.e2e-spec.ts` has each of these.
6. Run the project's own type-check and tests, then the OpenAPI check:

   ```bash
   python3 <skill>/scripts/check_openapi.py openapi.json
   ```

   Get the document from `/docs-json`, or write `SwaggerModule.createDocument()` to a file. The checker reads the contract, not the code: it can't see CON-1, COL-3 or ERR-4.

Report what you ran and what it said. If something couldn't run, say that.

## Review

Read the controllers, schemas, services, filter and `main.ts` together: most real defects sit between two files. Run the checker if a document is available. Look first for what loses data or misleads clients (CON-1, JSON-2, JSON-3, ERR-4, HTTP-1), then for the contract, then for style. If nothing guards the routes, open with that: it's outside these rules, but it decides whether the API can be exposed at all.

Report only what you can point at, worst first:

```markdown
## Findings
### 1. [MUST] CON-1: a stale update overwrites a newer one
`src/orders/orders.service.ts:42`. Two clients that read version 3 both succeed, and the first one's change is lost.
**Fix:** put the version in the UPDATE's WHERE clause, and answer 409 when no row matches.
**Breaking for clients:** yes, `version` becomes required. Accept it as optional first.

## Good as is
## Not checked
```

Keep the levels honest: call something a MUST only if the rule above does, or if it breaks the project's own contract. A working API that made another consistent choice (`page`/`limit`, snake_case) has one note for the whole choice, not a finding per endpoint. If nothing is wrong, say so.

## References

Read the one the task needs, not all of them.

| File | Read it when |
| --- | --- |
| [nestjs-implementation.md](references/nestjs-implementation.md) | Writing or wiring code, on Nest 11, or when an adapter behaves strangely |
| [http-semantics.md](references/http-semantics.md) | Choosing a method, a status or a header |
| [resource-design.md](references/resource-design.md) | Naming, nesting, actions, field formats, PATCH and PUT, async work, bulk |
| [problem-details.md](references/problem-details.md) | Designing errors, or adding an error code |
| [collections.md](references/collections.md) | Lists, cursors, filters, sorts, totals |
| [concurrency-and-retries.md](references/concurrency-and-retries.md) | Updates, ETag, If-Match, Idempotency-Key, rate limits |
| [evolution.md](references/evolution.md) | Changing a live API, versioning, deprecation |
| [rulebook-conflicts.md](references/rulebook-conflicts.md) | Someone cites another guideline |
| [json-api-profile.md](references/json-api-profile.md) | The project asks for JSON:API. Opt-in only |
| [sources.md](references/sources.md) | Checking where a rule comes from, or whether it's still current |
