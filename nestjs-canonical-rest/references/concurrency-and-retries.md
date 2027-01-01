# Concurrency and retries

Two different problems. **Lost update**: two clients edit the same version, and one change disappears. **Duplicate**: one client sends the same request twice, because the first response never arrived.

## Lost updates

Nest's docs put the version in the representation and in the update:

```
GET   /v1/orders/1                                -> { ..., "version": 3 }
PATCH /v1/orders/1  { "note": "gift", "version": 3 }  -> 200 { ..., "version": 4 }
PATCH /v1/orders/1  { "total": 10, "version": 3 }     -> 409 VERSION_CONFLICT
```

What makes it work is that one statement does the check and the write:

```sql
UPDATE orders SET note = $3, version = version + 1, updated_at = now()
WHERE id = $1 AND version = $2
RETURNING *
```

No row back means that it's gone (404) or that it changed (409): a second query tells which. These look right and aren't:

- `findOne()`, then `if (row.version !== dto.version)`, then `save()`: two requests pass the check together. A transaction at the default isolation level doesn't change that.
- TypeORM's `@VersionColumn()` with `save()`: it increments the version but doesn't compare it with the client's. Use `update({ id, version }, changes)` and look at `affected`.
- Prisma's `update({ where: { id } })`: use `updateMany({ where: { id, version } })` and look at `count`, or put `version` in the `where` next to the unique id.
- Writing back the whole entity: it also restores every column that someone else changed meanwhile.

For a state machine, the expected status can play the part of the version: `WHERE id = $1 AND status = 'pending'`.

**On a live API**, `version` starts optional: old clients don't send it, and their writes stay unconditional but still increment it, so that newer clients notice them. Say plainly that old clients can still overwrite, and make it required once they're gone. One trap: an old client that sends back the whole object it received now sends `version` too, and can get a 409 that it doesn't understand. If you can't rule that out, leave `version` out of the body and offer only `ETag` and `If-Match`, which no client sends by accident.

### ETag and If-Match

They are the same version, in HTTP's own vocabulary. They add cheap revalidation, and protection for requests that have no body.

- `ETag: "3"` is the version in quotes. It's only a valid strong tag if nothing else changes the representation: no per-user field, no embedded resource. Otherwise, hash what you send.
- `GET` with a matching `If-None-Match` answers 304.
- If a client sends `If-Match` on PATCH, DELETE or an action, the server MUST evaluate it and answer 412 when it's false, without writing (RFC 9110 §13.1.1). Ignoring it tells the client that it was protected when it wasn't.
- `If-Match: *` means "if it exists". A weak tag never matches.
- 412 is for the header and 409 for the body's `version`. With both present, If-Match is evaluated first. Since the body's `version` is required, If-Match alone is a 400 on PATCH: document that `version` is the normal way, or make it optional when the header is there.
- To force clients to send it, answer 428. Do that on a new API, not on a live one.

`common/http-resource.ts` in the templates provides the interceptor and `@IfMatch()`.

## Duplicates

- GET, PUT and DELETE are idempotent already. PATCH becomes safe to retry once it carries a version: the second attempt is a 409, and changes nothing.
- A POST with a real cost needs a key. Use Nest's package, rather than a hand-made table:

```typescript
// AppModule imports. The scope keeps one client's keys from replaying another's response.
IdempotencyModule.forRoot({ scope: (req: { user?: { id: string } }) => req.user?.id }),

// Controller
@Post()
@Idempotent({ required: true })
create(@Body({ schema: createOrderSchema }) dto: CreateOrderDto) { ... }
```

| Situation | Answer |
| --- | --- |
| Same key, same request, done | The stored response, with `Idempotent-Replayed: true` |
| Same key, still running | 409 `IDEMPOTENCY_KEY_IN_USE` and `Retry-After` |
| Same key, other body | 422 `IDEMPOTENCY_KEY_REUSED` |
| No key, `required: true` | 400 `IDEMPOTENCY_KEY_REQUIRED` |

- In production the package refuses to start on its in-memory store. Register a shared one: see https://docs.nestjs.com/reliability/idempotency.
- A unique constraint on a business key (`clientReference`) is a simpler guard, and a good second one. Map its violation to a 409 instead of a 500.
- Checking that no row exists before inserting is the same race as above.

## Rate limits

`@nestjs/throttler` answers 429 with `Retry-After`. Two traps: a throttler with a name other than `default` suffixes it (`Retry-After-long`), which no client understands, so keep the main one unnamed; and behind a proxy, every client shares one IP until `trust proxy` is set. Set `errorMessage` too, or the default text shows the exception's class name to clients.
