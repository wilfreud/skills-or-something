# HTTP semantics

Distilled from RFC 9110 (§ numbers below) and the status codes the NestJS docs use.

## Methods

| Method | Safe | Idempotent | Use | Nest |
| --- | --- | --- | --- | --- |
| GET, HEAD | yes | yes | Read | `@Get()`, 200 |
| POST | no | no | Create in a collection, or run an action | `@Post()`, 201 by default. Add `@HttpCode(200)` when nothing is created |
| PUT | no | yes | Replace the whole resource at a URI the client already knows | `@Put()` |
| PATCH | no | no | Change some fields | `@Patch()` |
| DELETE | no | yes | Remove | `@Delete()` with `@HttpCode(204)` |

- A GET MUST NOT have side effects that the client didn't ask for and would be held to (§9.2.1). Logging and counters are fine; `GET /orders/1/cancel` isn't, because crawlers, prefetchers and retries call it.
- Idempotent speaks of the effect, not of the response (§9.2.2). A second DELETE may answer 404.
- MUST NOT rely on a GET or DELETE body: it has no defined semantics (§9.3.1, §9.3.5), and proxies drop it. Put criteria in the query. If they can't fit, POST to a search resource.
- If the server picks the URI, creating is a POST, not a PUT (§9.3.4).

## Statuses

| Status | When | Obligations |
| --- | --- | --- |
| 200 | Read, update, action | |
| 201 | Something was created | `Location` identifies it, and the body represents it (§15.3.2) |
| 202 | Accepted, not done | Point to something the client can poll (§15.3.3) |
| 204 | Success, nothing to say | MUST have no body |
| 304 | `If-None-Match` matched on GET or HEAD | No body. MUST repeat the `ETag`, `Cache-Control` and `Vary` of the 200 (§15.4.5) |
| 400 | Invalid syntax, type, format or unknown field | `errors` list |
| 401 | Missing or invalid credentials | MUST send `WWW-Authenticate` (§15.5.2) |
| 403 | Known caller, not allowed | If existence is a secret, 404 instead (§15.5.4) |
| 404 | No such resource | Also for another tenant's record |
| 405 | Method not allowed | If sent, MUST carry `Allow` (§15.5.6). Nest answers 404 here, which is acceptable |
| 409 | Conflict with the current state | Say what the client can do about it (§15.5.10) |
| 410 | Gone for good | For a retired endpoint |
| 412 | `If-Match` is false | Nothing was written (§15.5.13) |
| 413 | Body too large | |
| 415 | Unsupported body format | |
| 422 | `Idempotency-Key` reused with another body | Not for validation: Nest answers 400 |
| 428 | `If-Match` is required but missing | RFC 6585. Only if you chose to require it |
| 429 | Rate limited | `Retry-After` |
| 500 | A bug | No cause in the body |
| 503 | Overloaded or in maintenance | `Retry-After` if known |

Check in this order, so that a response never says more than the caller may know: 401, 400, 404 (or 403), 412, 409. Nest's pipeline gives the first two for free, since guards run before pipes. RFC 9110 §13.2.1 asks for preconditions after the other checks: a request that would be a 404 anyway isn't a 412.

## Headers

- **`Location`** may be relative (§10.2.2). Prefer that: an absolute one built from the `Host` header lets a caller choose the domain that other clients are sent to.
- **`ETag`** MUST be sent without `W/` to be usable with `If-Match` (§13.1.1). MUST NOT be sent on a successful PUT unless the body was stored exactly as received (§9.3.4). Express breaks both by default: see [nestjs-implementation.md](nestjs-implementation.md).
- **`Retry-After`** is a number of seconds, or an HTTP date (§10.2.3).
- **`Cache-Control`**: send `no-store` for personal or secret data, and `private, no-cache` when clients should revalidate with an ETag. Without the header, caches may guess a lifetime.
- **`Vary`** names every request header that changes the representation, such as `Accept-Language`.
- New headers don't start with `X-`.
