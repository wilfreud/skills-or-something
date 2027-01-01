import { HttpException } from '@nestjs/common';
import { STATUS_CODES } from 'node:http';

/** One invalid input. `pointer` is a JSON Pointer fragment into the body; `parameter` names a path or query parameter. */
export interface ProblemError {
  detail: string;
  pointer?: string;
  parameter?: string;
}

/** RFC 9457 problem details, with the extension members this API uses. */
export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail?: string;
  errorCode?: string;
  errors?: ProblemError[];
}

/** Injection token: URI that prefixes every problem type, e.g. `https://api.example.com/problems`. Prefer an absolute one. */
export const PROBLEM_TYPE_BASE = Symbol('PROBLEM_TYPE_BASE');

const reasonPhrase = (status: number) => STATUS_CODES[status] ?? 'Error';

// VERSION_CONFLICT -> version-conflict / Version conflict
const slug = (errorCode: string) => errorCode.toLowerCase().replaceAll('_', '-');
const humanize = (errorCode: string) => {
  const words = errorCode.toLowerCase().replaceAll('_', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/**
 * Maps anything thrown to a problem. Nest's own `errorCode` is the stable identifier:
 * it yields the type URI, so services keep throwing plain Nest exceptions.
 */
export function toProblem(exception: unknown, typeBase?: string): ProblemDetails {
  const status = statusOf(exception);
  const generic: ProblemDetails = { type: 'about:blank', title: reasonPhrase(status), status };
  // A 5xx says nothing about its cause: the log has it.
  if (status >= 500 && !errorCodeOf(exception)) {
    return generic;
  }

  const detail = detailOf(exception);
  const problem: ProblemDetails = detail && detail !== generic.title ? { ...generic, detail } : generic;
  if (!(exception instanceof HttpException)) {
    return problem;
  }

  const body = exception.getResponse();
  const errorCode = errorCodeOf(exception);
  const errors = typeof body === 'object' ? (body as { errors?: ProblemError[] }).errors : undefined;
  return {
    ...problem,
    ...(errorCode && typeBase ? { type: `${typeBase.replace(/\/$/, '')}/${slug(errorCode)}`, title: humanize(errorCode) } : {}),
    ...(errorCode ? { errorCode } : {}),
    ...(Array.isArray(errors) ? { errors } : {}),
  };
}

function statusOf(exception: unknown): number {
  if (exception instanceof HttpException) {
    return exception.getStatus();
  }
  // Body parsers throw plain errors that carry a client status, such as 413 or 415.
  const status = (exception as { statusCode?: unknown } | null)?.statusCode;
  return typeof status === 'number' && status >= 400 && status < 500 ? status : 500;
}

// Nest 12 keeps `errorCode` on the exception, Nest 11 only in a custom body, and @nestjs/idempotency calls it `code`.
function errorCodeOf(exception: unknown): string | undefined {
  if (!(exception instanceof HttpException)) {
    return undefined;
  }
  const body = exception.getResponse() as { errorCode?: unknown; code?: unknown };
  const errorCode = (exception as { errorCode?: unknown }).errorCode ?? body.errorCode ?? body.code;
  return typeof errorCode === 'string' && /^[A-Z][A-Z0-9_]*$/.test(errorCode) ? errorCode : undefined;
}

function detailOf(exception: unknown): string | undefined {
  const body = exception instanceof HttpException ? exception.getResponse() : exception;
  if (typeof body === 'string') {
    return body;
  }
  const message = (body as { message?: unknown } | null)?.message;
  if (Array.isArray(message)) {
    return message.join('; ');
  }
  return typeof message === 'string' ? message : undefined;
}
