import { VersioningType, type INestApplication } from '@nestjs/common';

const JSON_TYPES = ['application/json', 'application/merge-patch+json'];

/** What a provider can't register. Called by main.ts and by the e2e tests, so both run the same API. */
export function configureApp(app: INestApplication) {
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  // The adapters' own APIs differ, and INestApplication doesn't declare them.
  const platform = app as unknown as {
    set(name: string, value: unknown): void;
    useBodyParser(type: string | string[], options?: object, parser?: unknown): void;
  };
  switch (app.getHttpAdapter().getType()) {
    case 'express':
      // Express hashes every body, PUT responses included, into a weak tag that If-Match can never match.
      platform.set('etag', false);
      platform.useBodyParser('json', { type: JSON_TYPES });
      break;
    case 'fastify': {
      // Fastify only parses application/json: give merge patches its own parser, prototype-poisoning checks included.
      const parseJson = app.getHttpAdapter().getInstance().getDefaultJsonParser('error', 'error');
      platform.useBodyParser('application/merge-patch+json', {}, (request: unknown, body: Buffer, done: unknown) =>
        parseJson(request, body.toString('utf8'), done),
      );
      break;
    }
    default:
      platform.useBodyParser('json', { type: JSON_TYPES });
  }
}
