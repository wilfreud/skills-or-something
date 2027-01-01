# Evolving a live API

## What breaks clients

| Compatible | Breaking |
| --- | --- |
| A new endpoint | Removing or renaming anything |
| A new optional input, whose absence keeps the old behaviour | A new required input, or a stricter validation |
| A new field in a response | Changing a type, a format, a unit or a nullability |
| A new `errorCode` for a new situation | Changing the status or the code of an existing one |
| A new enum value in a response, if the docs said that values may be added | A new enum value otherwise |
| | A different default, sort order or page shape |
| | The error body: `{ statusCode, message }` to problem details |

Turning on `forbidNonWhitelisted`, or moving from `z.object()` to `z.strictObject()`, is a stricter validation. On a live API, log the unknown fields first.

## Versions

```typescript
app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
```

- Call it before creating the OpenAPI document, or its paths lack the prefix.
- Only the major version is in the URI. `info.version` in the OpenAPI document carries the full one.
- Version one controller, not the whole API: `@Controller({ path: 'orders', version: '2' })`. Routes that didn't change can serve both: `version: ['1', '2']`.
- Health checks and webhooks are `VERSION_NEUTRAL`.
- Both versions call the same service. Only the schemas and mappers differ.
- Don't combine it with `setGlobalPrefix('v1')`: you'd get `/v1/v1`. `setGlobalPrefix('api')` is fine.

Before creating a version, try to add: a new field next to the old one is cheaper for everyone.

## Retiring

1. Mark it `deprecated: true` in `@ApiOperation()`, and say what replaces it.
2. Send the headers on every response. The first is a structured-field date (RFC 9745), the second an HTTP date (RFC 8594):

   ```typescript
   @Header('Deprecation', '@1798761600')
   @Header('Sunset', 'Thu, 01 Jul 2027 00:00:00 GMT')
   ```

   The sunset can't come before the deprecation.
3. Measure who still calls it, and contact them. Headers alone are rarely read.
4. After the date, answer 410 for a while, then remove the route.

## Moving to problem details

Use a new version, or negotiate: answer `application/problem+json` only when `Accept` asks for it, and the old body otherwise. An intermediate step is to keep `statusCode` and `message` as extension members next to the standard ones.
