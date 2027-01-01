import { BadRequestException, Injectable, StandardSchemaValidationPipe, type ArgumentMetadata } from '@nestjs/common';
import type { ProblemError } from './problem-details.js';

type Issues = Parameters<NonNullable<ConstructorParameters<typeof StandardSchemaValidationPipe>[0]>['exceptionFactory'] & {}>[0];

const MAX_ERRORS = 50;

class SchemaIssues extends Error {
  constructor(readonly issues: Issues) {
    super('Validation failed');
  }
}

/**
 * Nest's StandardSchemaValidationPipe, answering the same 400 with one `errors` entry per issue.
 * `exceptionFactory` alone isn't enough: it doesn't know whether the input was the body or a parameter.
 */
@Injectable()
export class ProblemValidationPipe extends StandardSchemaValidationPipe {
  constructor() {
    super({ exceptionFactory: (issues) => new SchemaIssues(issues) });
  }

  override async transform<T = unknown>(value: T, metadata: ArgumentMetadata): Promise<T> {
    try {
      return await super.transform(value, metadata);
    } catch (error) {
      if (!(error instanceof SchemaIssues)) {
        throw error;
      }
      throw new BadRequestException(
        {
          message: 'The request is invalid. See errors.',
          errors: error.issues.flatMap(perKey).slice(0, MAX_ERRORS).map((issue) => toProblemError(issue, metadata)),
        },
        { errorCode: 'VALIDATION_FAILED' },
      );
    }
  }
}

/** Zod reports every unknown key of an object as one issue on the object. Clients need to see which field it was. */
function perKey(issue: Issues[number]): Issues[number][] {
  const { code, keys } = issue as { code?: unknown; keys?: unknown };
  return code === 'unrecognized_keys' && Array.isArray(keys)
    ? keys.map((key: string) => ({ message: 'Unknown field', path: [...(issue.path ?? []), key] }))
    : [issue];
}

function toProblemError(issue: Issues[number], { type, data }: ArgumentMetadata): ProblemError {
  const path = (issue.path ?? []).map((segment) => String(typeof segment === 'object' ? segment.key : segment));
  const detail = issue.message;
  if (type === 'query' || type === 'param') {
    const name = [data, ...path].filter(Boolean).join('.');
    return name ? { detail, parameter: name } : { detail };
  }
  if (type === 'body') {
    const segments = data ? [data, ...path] : path;
    // RFC 6901: escape ~ then /, then percent-encode, since `#...` is a URI fragment.
    return { detail, pointer: `#${segments.map((s) => `/${encodeURIComponent(s.replaceAll('~', '~0').replaceAll('/', '~1'))}`).join('')}` };
  }
  return { detail };
}
