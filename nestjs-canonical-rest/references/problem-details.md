# Problem details (RFC 9457)

```http
HTTP/1.1 400 Bad Request
Content-Type: application/problem+json

{
  "type": "https://api.example.com/problems/validation-failed",
  "title": "Validation failed",
  "status": 400,
  "detail": "The request is invalid. See errors.",
  "errorCode": "VALIDATION_FAILED",
  "errors": [
    { "detail": "Expected 3 letters", "pointer": "#/currency" },
    { "detail": "Too big: expected number to be <=100", "parameter": "limit" }
  ]
}
```

| Member | Rule |
| --- | --- |
| `type` | Identifies the kind of problem. Use an absolute URI, and never change it. `about:blank` when the status says it all: `title` is then the status phrase |
| `title` | The same for every occurrence of a type |
| `status` | MUST equal the real status |
| `detail` | About this occurrence, and how to fix it. Clients MUST NOT parse it |
| `instance` | Optional URI of this occurrence. The request path isn't one: it's the same for every failure. Omit it unless you have a real occurrence id |
| `errorCode` | Extension. Nest's own machine-readable code, in `UPPER_SNAKE_CASE` |
| `errors` | Extension, one entry per invalid input. `pointer` is a JSON Pointer fragment (RFC 6901: `~` is `~0`, `/` is `~1`) |

Clients MUST ignore members they don't know, so adding an extension is compatible.

## Adding an error

Throw it from the service, with a code:

```typescript
throw new ConflictException('A shipped order cannot be cancelled', { errorCode: 'ORDER_ALREADY_SHIPPED' });
```

The filter does the rest: `type` becomes `<base>/order-already-shipped` and `title` becomes `Order already shipped`. On Nest 11, which has no such option, put the code in the body: `new ConflictException({ message: '...', errorCode: '...' })`.

- Add a code only if a client would act differently on it. A plain 404 on an unknown path doesn't need one.
- A new type MUST document its URI, title and status. Serve a page at that URI, or list the codes in the OpenAPI description.
- Codes are contract. Renaming one is a breaking change.
- With several independent problems, report the most relevant one. `errors` lists many violations of the same type, not many types.

## Never

- MUST NOT expose a stack, SQL, a hostname or a library's message in a 5xx. Log it instead.
- MUST NOT echo a secret or a whole invalid value back in `detail`.
- MUST NOT answer 200 with an error inside.
- Don't say which of the email or the password was wrong.
- Don't write an error body in a controller, a guard or an interceptor. There is one filter.

## OpenAPI

`@ApiProblem(400, 404, 409)`, from the templates, documents the media type and the schema. Nest's own `@ApiNotFoundResponse()` alone documents no body.
