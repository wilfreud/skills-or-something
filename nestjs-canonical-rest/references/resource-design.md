# Resource design

## Paths

- Plural collections, kebab-case: `/v1/orders`, `/v1/price-lists/{priceListId}`. Singletons are singular: `/v1/me`, `/v1/orders/{id}/shipping-address`.
- Nest only for ownership, one level if you can: `/projects/{projectId}/tasks` to list and create. Once it has its own id, address it directly: `/tasks/{id}`. Three levels is the limit.
- The resources are what clients think about, not your tables. A join table isn't a resource unless it has a meaning (`memberships`).
- Ids are opaque strings. Prefer UUIDs to sequential numbers, and check ownership either way: an unguessable id isn't access control.

## State changes

If the client is setting a value, use PATCH. If it asks for something to happen, with rules and side effects, use an action:

```
POST /v1/orders/{id}/cancel     200, the order
POST /v1/orders/{id}/ship       200, the order
```

- `@HttpCode(200)`: nothing is created.
- Validate the transition in the service. A forbidden one is a 409 with an `errorCode`.
- Repeating an action that already took effect returns the current resource, so a retry after a timeout is harmless.
- If the action leaves something behind that clients read (a refund, a shipment), make it a resource: `POST /orders/{id}/refunds`, 201.

## PATCH and PUT

- PATCH takes a partial object with JSON Merge Patch semantics (RFC 7396): absent is unchanged, `null` clears, arrays are replaced whole. Accept `application/json`, as Nest's docs do, and `application/merge-patch+json`.
- Merge Patch can't store a `null` that differs from "absent". If that matters, or for edits inside arrays, add a sub-resource.
- A nullable field is `.nullable().optional()`, others only `.optional()`. Otherwise a `null` reaches the database as a 500.
- Build the update schema from field schemas. `createSchema.partial()` keeps the `.default()`s, and every PATCH then resets those fields.
- An empty PATCH is a 400.
- PUT suits small whole values at a known URI: `PUT /cart/items/{productId}`, `PUT /orders/{id}/shipping-address`. A PUT that ignores missing fields is a PATCH with the wrong name.

## Fields

| Kind | Format |
| --- | --- |
| Name | camelCase, no abbreviation |
| Timestamp | RFC 3339 in UTC, `2027-01-01T09:30:00.000Z`, named `...At` |
| Date | `2027-01-01`, named `...On` or `...Date` |
| Money | `total: 1999, currency: "EUR"`. Never a float |
| Enum | Lowercase strings. Document that values may be added |
| Large integer | String above 2^53 |
| Duration, size | The unit in the name: `timeoutSeconds` |
| Boolean | Positive: `active`, not `notDisabled`. Use an enum if a third state is likely |
| No value | `null` in responses, rather than a missing field. Empty arrays are `[]` |

## Work that outlives the request

`POST /v1/exports` answers 202 with `Location: /v1/exports/{id}` and the job resource: `{ "id", "status": "pending" }`. The client polls it. `status` ends as `succeeded`, with a link to the result, or `failed`, with a problem object. A failed job is still a 200 on its own URI: the read worked.

## Bulk

Make it atomic when you can: all or nothing, with pointers such as `#/items/3/sku`, and a cap on the number of items. If items succeed independently, answer 207 with a status per item, and document it loudly: clients will read a 2xx as complete success.
