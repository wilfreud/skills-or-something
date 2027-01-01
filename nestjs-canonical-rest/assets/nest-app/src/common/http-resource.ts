import {
  createParamDecorator,
  Injectable,
  PreconditionFailedException,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { ApiHeader } from '@nestjs/swagger';
import { map, type Observable } from 'rxjs';

/** A strong validator: valid only while the representation is a function of the version alone. */
export const entityTag = (version: number) => `"${version}"`;

/** Whether the request's If-Match lets a write happen on this version. */
export type VersionPrecondition = (version: number) => boolean;

const tags = (header: string): string[] => header.match(/(?:W\/)?"[^"]*"/g) ?? [];

type HeaderMap = Record<string, string | undefined>;

export function parseIfMatch(header: string | undefined): VersionPrecondition {
  if (header === undefined || header.trim() === '*') {
    return () => true;
  }
  // Strong comparison: a weak tag never matches.
  const accepted = tags(header);
  return (version) => accepted.includes(entityTag(version));
}

/** `@IfMatch() mayWrite: VersionPrecondition`. Always true when the client sent no If-Match. */
export const IfMatch = createParamDecorator((_: unknown, context: ExecutionContext) =>
  parseIfMatch(context.switchToHttp().getRequest<{ headers: HeaderMap }>().headers['if-match']),
);

export const ApiIfMatch = () =>
  ApiHeader({ name: 'If-Match', required: false, description: 'Write only if the resource still has this ETag' });

export const preconditionFailed = (): never => {
  throw new PreconditionFailedException('The resource is no longer at the version named by If-Match', {
    errorCode: 'PRECONDITION_FAILED',
  });
};

/**
 * Sends `ETag` for a representation that has a `version`, and answers 304 to a matching If-None-Match.
 * Skips PUT: RFC 9110 forbids a validator there unless the body was stored exactly as sent.
 */
@Injectable()
export class EntityTagInterceptor implements NestInterceptor {
  constructor(private readonly adapterHost: HttpAdapterHost) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const { httpAdapter } = this.adapterHost;
    const request = context.switchToHttp().getRequest<{ headers: HeaderMap }>();
    const response: unknown = context.switchToHttp().getResponse();
    const method = httpAdapter.getRequestMethod(request) as string;

    return next.handle().pipe(
      map((body: unknown) => {
        const version = (body as { version?: unknown } | null | undefined)?.version;
        if (typeof version !== 'number' || method === 'PUT') {
          return body;
        }
        const tag = entityTag(version);
        httpAdapter.setHeader(response, 'ETag', tag);
        const noneMatch = request.headers['if-none-match'];
        if ((method !== 'GET' && method !== 'HEAD') || noneMatch === undefined) {
          return body;
        }
        // Weak comparison: a proxy that compresses may have turned "3" into W/"3".
        const unchanged = noneMatch.trim() === '*' || tags(noneMatch).some((t) => t.replace(/^W\//, '') === tag);
        if (!unchanged) {
          return body;
        }
        httpAdapter.status(response, 304);
        return undefined;
      }),
    );
  }
}

/** Location of a resource just created by a POST to its collection. Relative, so no Host header is trusted. */
export function createdLocation(request: { originalUrl?: string; url: string }, id: string): string {
  const [path = ''] = (request.originalUrl ?? request.url).split('?');
  return `${path.replace(/\/+$/, '')}/${encodeURIComponent(id)}`;
}
