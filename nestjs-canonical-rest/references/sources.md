# Sources

The references are paraphrased from these. They were read at the versions below, in December 2026 and January 2027.

| Source | Version read | License | Used for |
| --- | --- | --- | --- |
| [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110), HTTP Semantics | June 2022 | IETF Trust | Methods, statuses, conditional requests |
| [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457), Problem Details | July 2023 | IETF Trust | Error body |
| [RFC 5789](https://www.rfc-editor.org/rfc/rfc5789) PATCH, [RFC 7396](https://www.rfc-editor.org/rfc/rfc7396) Merge Patch | | IETF Trust | Partial updates |
| [RFC 6585](https://www.rfc-editor.org/rfc/rfc6585) | | IETF Trust | 428, 429 |
| [RFC 9745](https://www.rfc-editor.org/rfc/rfc9745) Deprecation, [RFC 8594](https://www.rfc-editor.org/rfc/rfc8594) Sunset | | IETF Trust | Retiring endpoints |
| [NestJS docs](https://docs.nestjs.com) | [`88983d4`](https://github.com/nestjs/docs.nestjs.com/tree/88983d4eaed9cc0362157add16ecc26608a92c17), 2026-12-30 | See the repository | Everything Nest |
| [Zalando RESTful API Guidelines](https://opensource.zalando.com/restful-api-guidelines/) | [`53e2970`](https://github.com/zalando/restful-api-guidelines/tree/53e2970008ca2a59321daa507030774cbcf37662), 2026-12-09 | CC BY 4.0 | Gaps, and the review method |
| [Google AIPs](https://google.aip.dev) | [`b78e92a`](https://github.com/aip-dev/google.aip.dev/tree/b78e92a9bfdaa03013e32325ba84068ebc570cd8), 2026-11-20 | CC BY 4.0 | Gaps: 121, 122, 130 to 136, 148, 154, 155, 158, 180, 185, 193 |
| [Microsoft REST API Guidelines](https://github.com/microsoft/api-guidelines) | [`1c58ca7`](https://github.com/microsoft/api-guidelines/tree/1c58ca7f1eb51768cb4e21facd6ce0154ee4db64), 2026-10-30 | CC BY 4.0 | Gaps (the Azure guidelines) |
| [JSON:API 1.1](https://jsonapi.org/format/1.1/) | 1.1 | See the site | The opt-in profile |
| [Fielding, chapter 5](https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm) | 2000 | Not reproduced | The constraints |

## Nest pages behind the decisions

| Decision | Page |
| --- | --- |
| `{ items, nextCursor }`, strict queries, `version` and 409 | `/tutorials/mongodb-crud-api`, `/tutorials/project-management-api` |
| `POST /:id/cancel` with 200, PUT for cart items | `/tutorials/ecommerce-backend` |
| `errorCode` | `/exception-filters#machine-readable-error-codes` |
| Problem details in a filter | `/migrating/spring-boot` |
| Schema validation, unknown properties | `/application/validation` |
| Response schemas | `/application/serialization` |
| Versioning | `/http/versioning` |
| Idempotency keys | `/reliability/idempotency` |

Nest also publishes [general agent skills](https://github.com/nestjs/agent-skills) for modules, auth, data, testing and production. They complement this one, which only covers the HTTP contract.

## On REST itself

Fielding's constraints are client-server, stateless, cacheable, uniform interface, layered system, and optional code on demand. This skill produces what most people call a REST API: resources, standard methods, stateless requests, cache validators. It doesn't drive clients by hypermedia, which Fielding requires and neither Nest's docs nor Google's or Microsoft's do. Don't claim otherwise.

## Keeping it current

Before relying on a Nest detail in a later major version, check the live docs. If they now disagree with this skill, they win: say so, and follow them.
