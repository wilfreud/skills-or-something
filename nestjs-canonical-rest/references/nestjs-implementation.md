# NestJS implementation

Everything here was run on Nest 12.8 with the Express, Fastify and Node adapters. The Nest 11 notes were run on 11.2 with Express and Fastify.

- [Template map](#template-map)
- [Wiring](#wiring)
- [Adapter behaviour you would otherwise discover in production](#adapter-behaviour-you-would-otherwise-discover-in-production)
- [Validation tracks](#validation-tracks)
- [Responses](#responses)
- [OpenAPI](#openapi)
- [Nest 11](#nest-11)
- [Testing](#testing)

## Template map

Under `assets/nest-app/src/`:

| File | Provides |
| --- | --- |
| `common/problem-details.ts` | `toProblem()`, which maps anything thrown to RFC 9457, and the `PROBLEM_TYPE_BASE` token |
| `common/problem-details.filter.ts` | The global filter: media type, `WWW-Authenticate` on 401, logs for 5xx |
| `common/problem-validation.pipe.ts` | `StandardSchemaValidationPipe`, plus an `errors` list with pointers and parameter names |
| `common/http-resource.ts` | `EntityTagInterceptor`, `@IfMatch()`, `createdLocation()` |
| `common/cursor.ts` | `cursor` and `limit` schemas, `encodeCursor()` |
| `common/api-problem.decorator.ts` | `@ApiProblem(400, 404)` for OpenAPI |
| `app.setup.ts` | Versioning, ETag and body parser settings, per adapter |
| `orders/` | A complete feature that uses all of it |

`assets/class-validator/class-validator-problem.factory.ts` replaces the validation pipe for class-validator apps.

Copy what the project lacks. If it only needs the error format, the first three files are enough. Replace `https://api.example.com/problems` with the project's own URI. If there isn't one yet, leave the token out and ask: `type` then stays `about:blank`, and `errorCode` still identifies the problem. Don't invent a domain, since clients may come to depend on `type`.

## Wiring

```typescript
providers: [
  { provide: PROBLEM_TYPE_BASE, useValue: 'https://api.example.com/problems' },
  { provide: APP_PIPE, useClass: ProblemValidationPipe },
  { provide: APP_FILTER, useClass: ProblemDetailsFilter },
  { provide: APP_INTERCEPTOR, useClass: EntityTagInterceptor },
  { provide: APP_INTERCEPTOR, useClass: StandardSchemaSerializerInterceptor },
],
```

- As providers, not in `main.ts`: they get dependency injection, and the tests that boot `AppModule` run them too. What can't be a provider goes in `configureApp()`, called by both `main.ts` and the tests.
- The tag interceptor comes first, so it's the outermost and sees the serialized body.
- A filter that catches one error class (a unique constraint, for example) is declared AFTER the catch-all: Nest tries the last one first. Or map the error in the repository, and throw a `ConflictException`.
- Services throw Nest exceptions, as the docs do. They don't touch the request or the response.

## Adapter behaviour you would otherwise discover in production

| What | Express | Fastify | Node adapter | The templates |
| --- | --- | --- | --- | --- |
| Automatic `ETag` | Weak body hash on every response, PUT and errors included. It can never satisfy `If-Match` | none | none | Turn Express's off. The interceptor sends `"<version>"` |
| 304 for your own `ETag` | yes, outside `Cache-Control: no-cache` requests | no | no | The interceptor does it everywhere |
| `application/merge-patch+json` | Body is `undefined`, so validation fails oddly | 415 | `undefined` | Registered in `configureApp()` |
| Wrong `Content-Type` | 400 from validation | 415, except `text/plain`, which arrives as a string | 400 from validation | Left as is |
| Wrong method on a known path | 404 | 404 | 404 | Left as is: a 405 would need `Allow` |
| `UnauthorizedException` | No `WWW-Authenticate` | same | same | The filter adds `Bearer`, unless a guard set its own |
| Default body limit | 100 kB | 1 MiB | 100 kB | Set it per need |
| `/orders/search` declared after `/orders/:id` | `:id` wins | `search` wins | `search` wins | Declare static routes first. `routeConflictPolicy` warns about it |

- **Nest 11 on Express rewrites an error's `Content-Type` to `application/json`** when the filter passes an object to `httpAdapter.reply()`. The template passes a string, which works everywhere.
- `@Res()` without `{ passthrough: true }` disables interceptors, `@HttpCode()` and serialization for that route.
- A 413 or a malformed JSON body is thrown by the body parser, before any route. The global filter still sees it. Payload errors aren't always `HttpException`s: `toProblem()` reads their `statusCode`.
- In a filter, use `HttpAdapterHost`, not `response.json()`, which Fastify doesn't have.

## Validation tracks

**Standard Schema** (Nest 12, the default for new apps). Zod schemas live in `orders.schemas.ts`, and types come from `z.infer`.

```typescript
@Patch(':id')
update(@Param('id', { schema: z.uuid() }) id: string, @Body({ schema: updateOrderSchema }) dto: UpdateOrderDto)
```

- Only parameters with a `schema` are validated. One without it goes through unchecked, silently.
- `@Headers()` takes no schema. Write a param decorator, such as `@IfMatch()`.
- The pipe returns the schema's output, so transforms and defaults apply.

**class-validator**. `classValidatorProblemPipe()` sets `whitelist`, `forbidNonWhitelisted` and `transform`, and keeps the same error body.

- `@IsOptional()` also lets `null` through. For "may be absent, not null", use `@ValidateIf((_, value) => value !== undefined)`.
- Nested objects need `@ValidateNested()` and `@Type()`.
- **A field the client didn't send exists on the DTO, as `undefined`**, when TypeScript targets ES2022 or later. So `{ ...row, ...dto }` erases it, and a PATCH of the title wipes the body. Drop the `undefined` values before merging or writing: `Object.fromEntries(Object.entries(dto).filter(([, value]) => value !== undefined))`. Zod leaves the key out.
- Validate ids with `ParseUUIDPipe`. Its 400 has a `detail` but no `errors` list.

Both can run in one app during a migration. Don't start one.

## Responses

- `@SerializeOptions({ schema })` with `StandardSchemaSerializerInterceptor` is the allowlist. A mismatch is a 500, so the mapper must produce what the schema says, ISO strings for dates included.
- The interceptor applies the schema to each element of an array. A page is an object, so it takes the page's schema.
- With classes, use `ClassSerializerInterceptor`. It only filters class instances: a plain object, which is what most ORMs return, goes out whole. Prefer a mapper.
- `Location`: `response.header('Location', createdLocation(request, id))` works on the three adapters. If a gateway strips a path prefix, add it back.

## OpenAPI

```typescript
const config = new DocumentBuilder().setTitle('Orders API').setVersion('1.0.0').addBearerAuth().build();
SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, config));
```

- Zod 4.2 and later needs no converter: the schemas on `@Body`, `@Query` and `@Param` are documented as they are.
- `@SerializeOptions()` documents nothing. Repeat the schema: `@ApiOkResponse({ standardSchema: orderResponseSchema })`.
- `.transform()` on a response schema can't be documented. Do the conversion in the mapper.
- Guards don't protect `/docs`, `/docs-json` and `/docs-yaml`. Disable them in production, or protect them upstream.
- For a contract file in CI, write `createDocument()` to disk and run the checker on it. Compare it with the last released one to catch breaking changes.

## Nest 11

| Nest 12 | On 11 |
| --- | --- |
| `StandardSchemaValidationPipe`, `@Body({ schema })` | `classValidatorProblemPipe()` |
| `StandardSchemaSerializerInterceptor` | A mapper per resource |
| `{ errorCode }` in the exception's options | In the body: `new ConflictException({ message, errorCode })`. The filter reads both |
| `@ApiOkResponse({ standardSchema })` | `@ApiOkResponse({ type: OrderResponseDto })` |
| `routeConflictPolicy` | Declare static routes first |
| ESM, `.js` in imports | Usually CommonJS: drop the extensions |

In `http-resource.ts`, move `errorCode` into the body of `PreconditionFailedException`. The rest compiles unchanged. Don't upgrade Nest as a side effect of an API task.

## Testing

Test through HTTP, with the real pipe, filter and adapter:

```typescript
const app = (await Test.createTestingModule({ imports: [AppModule] }).compile()).createNestApplication();
configureApp(app);
```

`createNestApplication()` is Express. Pass `new FastifyAdapter()` or `new NodeAdapter()` if that's what production runs. For CON-1, send ten updates from the same version at once, and expect exactly one 200. Run it against the real database: an in-memory fake proves nothing about the SQL.
