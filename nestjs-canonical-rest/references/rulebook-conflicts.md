# Where the sources disagree

Each row is settled: an RFC MUST first, then the current NestJS docs, then Zalando, AIP and Microsoft. A published contract still comes before this table.

| Question | NestJS docs | Zalando | Google AIP | Microsoft | **Here** |
| --- | --- | --- | --- | --- | --- |
| JSON field case | `createdAt` | `created_at` (#118) | `create_time` | `createdAt` | **camelCase** |
| Path case | `webhook-endpoints` | kebab-case (#129) | camelCase | kebab-case | **kebab-case** |
| Version | URI by default, `/v1` | never in the URI (#115) | `/v1` (185) | `?api-version=` | **URI** |
| Actions | `POST /orders/{id}/cancel` | model them as nouns (#138) | `POST /orders/{id}:cancel` (136) | `:cancel` | **`POST /{id}/{verb}`** |
| Invalid input | 400 | 400 (#150) | 400 | 400 | **400**, although RFC 9110 allows 422 |
| Page shape | `{ items, nextCursor }` | `items`, `self`, `next`... links (#248) | `next_page_token` (158) | `{ value, nextLink }` | **`{ items, nextCursor }`** |
| Page size over the max | 400 | | reduce it silently (158) | | **400** |
| Partial update | PATCH, `application/json` | merge-patch | PATCH with a field mask (134) | merge-patch | **PATCH**, both media types |
| Stale update | `version` in the body, 409 | ETag and If-Match, 412 (#182) | etag, ABORTED (154) | If-Match, 412 | **Both**: 409 for the body, 412 for the header |
| Deleting what's missing | 404 | 404 | NOT_FOUND (135) | 204 | **404** |
| Enum values | `shipped` | `SHIPPED` (#240) | `SHIPPED` | | **lowercase** |
| Money | integer, in cents | `{ amount: decimal, currency }` (#173) | `Money` message | | **integer plus `currency`** |
| Unknown input field | `z.object()` strips, `z.strictObject()` rejects | reject (#109) | | reject | **reject** |
| Error body | `{ statusCode, message, error, errorCode }` by default, problem details through a filter | problem details (#176) | `google.rpc.Status` (193) | `{ error: { code } }` | **problem details**, with Nest's `errorCode` |
| Timestamps | `createdAt` | `created_at` (#235) | `create_time` (148) | | **`...At`**, RFC 3339 UTC |

Three of these need a word.

- **Errors.** Nest's default body isn't wrong, and its docs don't claim a standard. They do document the filter that produces `application/problem+json`, so using RFC 9457 is a Nest-supported choice rather than a departure. `errorCode` stays, because Nest's docs make it the thing clients branch on.
- **Stale updates.** The docs use `version` and 409. RFC 9110 doesn't require If-Match, only that a received one be honoured. Supporting both follows each.
- **Unknown fields.** The docs offer both behaviours, and choose the strict one for updates and list queries, because a silently ignored field looks like a success. The same reasoning holds for creation. The published schema then says `additionalProperties: false`, which Zalando #111 dislikes: clients must not read it as a promise that fields will never be added.

If someone wants another column of this table, it's their API: apply it everywhere, and write the choice down.
