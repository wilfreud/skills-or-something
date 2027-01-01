import { z } from 'zod';

/** The sort it was made for, then the last item's sort value and id. */
export type Cursor = [sort: string, value: string | number, id: string];

const cursorTuple = z.tuple([z.string().max(50), z.union([z.string().max(200), z.number()]), z.string().max(100)]);

export const encodeCursor = (cursor: Cursor) => Buffer.from(JSON.stringify(cursor)).toString('base64url');

/** Opaque to clients, but still client input: decoded and validated before it reaches a query. */
export const cursor = z
  .string()
  .max(600)
  .transform((value, ctx): Cursor => {
    try {
      return cursorTuple.parse(JSON.parse(Buffer.from(value, 'base64url').toString('utf8')));
    } catch {
      ctx.addIssue({ code: 'custom', message: 'Invalid cursor' });
      return z.NEVER;
    }
  });

export const limit = z.coerce.number().int().min(1).max(100).default(20);
