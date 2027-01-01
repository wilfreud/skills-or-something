# Collections

Nest's own tutorials settle the shape, so there is nothing to invent:

```
GET /v1/orders?status=paid&sort=-createdAt&limit=20&cursor=WyItY3JlYXRlZEF0Il0
200 { "items": [ ... ], "nextCursor": "..." }
```

`nextCursor` is `null` on the last page. An empty result is 200 with `[]`, not a 404. Extra page-level facts go beside `items`.

## Query

- Use a strict schema, so that `?stauts=paid` is a 400 rather than the whole table.
- `limit` is coerced, from 1 to 100, and defaults to 20. Too large is a 400, as Nest's docs do. Don't clamp silently.
- Filters are named after the fields: `status=paid`, `minTotal=100`, `createdAfter=...`. No query language until someone needs one.
- For booleans use `z.stringbool()`. `z.coerce.boolean()` turns `"false"` into `true`.
- `sort` takes one value from an enum, with `-` for descending. Each has an index.

## Cursor

The cursor holds the last row's sort value and its id. The next page starts after them:

```sql
WHERE (created_at, id) < ($1, $2)
ORDER BY created_at DESC, id DESC
LIMIT $limit + 1
```

- The id makes the order total. Without it, rows that share a timestamp are repeated or skipped at a page boundary.
- The extra row says whether there's a next page, without a `COUNT(*)`.
- The cursor's precision must be the column's. PostgreSQL keeps microseconds and a JavaScript `Date` milliseconds: store `timestamp(3)`, or rows vanish between pages.
- A nullable sort column needs its own handling. Avoid it.
- It's client input: decode and validate it, and answer 400 if it's malformed or was made for another sort.
- It MUST NOT grant access. Apply the tenant and permission filter on every page.
- Clients treat it as opaque, so its content may change.

`common/cursor.ts` in the templates does the encoding and validation.

## When to do otherwise

- **Jump to page N** in a small back-office table: `page` and `limit` are fine, and Nest's docs show them too. Cap the depth, and keep the unique tiebreaker.
- **A total** costs a full count on every request. Leave it out, or offer it as a separate endpoint or an explicit parameter.
- **A closed, small set** (countries, roles) still answers `{ items, nextCursor: null }`, so that it can grow.
- **The project already pages another way.** Follow it.
