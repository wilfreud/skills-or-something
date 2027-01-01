# JSON:API 1.1 profile

Only when the project or its clients ask for JSON:API. It replaces the shapes in COL-1 and ERR-1, and can't be mixed with them in the same API.

- MUST use `Content-Type: application/vnd.api+json`. Answer 415 if the request adds a parameter other than `ext` or `profile`, and 406 if every JSON:API entry of `Accept` has one.
- Register the media type with the body parser, as `app.setup.ts` does for merge-patch. Express and the Node adapter would otherwise see no body.
- A document has `data` or `errors`, MUST NOT have both. A resource is `{ type, id, attributes, relationships }`, and `id` is a string.
- Foreign keys are `relationships`, not attributes. `include=customer` adds the related resources in `included`, each once.
- A collection is an array in `data`, `[]` when empty. Page links go in `links`: `first`, `last`, `prev`, `next`, with `null` or nothing where there's none. Cursor parameters are in the `page[...]` family.
- Query strings such as `page[cursor]` stay flat keys in Express 5: declare `'page[cursor]'` in the schema.
- An unsupported `include`, `sort` or `fields` MUST be a 400.
- Creating answers 201 with `Location`. A `type` or `id` that doesn't match the URI is a 409. A client-generated id is a 403 if you don't accept them.
- In PATCH, missing attributes are unchanged.
- Errors are `{ "errors": [{ "status": "400", "code": "...", "title": "...", "detail": "...", "source": { "pointer": "/data/attributes/total" } }] }`. `status` is a string, and the pointer has no `#`. Write them from the same single filter.

The templates don't implement this. Prefer a maintained serializer to a hand-written one, and check its Nest version.
