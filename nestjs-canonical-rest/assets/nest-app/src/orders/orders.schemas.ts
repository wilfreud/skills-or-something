import { z } from 'zod';
import { cursor, limit } from '../common/cursor.js';

export const orderId = z.uuid();
export const orderStatus = z.enum(['pending', 'paid', 'shipped', 'cancelled']);

const customerId = z.uuid();
const note = z.string().trim().max(500);
// In minor units: 1999 is 19.99.
const total = z.number().int().positive().max(100_000_000);
const currency = z.string().regex(/^[A-Z]{3}$/, 'Expected an ISO 4217 code');

// Strict, like every request schema here: an unknown or misspelled field is a 400, not a silent no-op.
export const createOrderSchema = z.strictObject({ customerId, total, currency, note: note.nullable().default(null) });
export type CreateOrderDto = z.infer<typeof createOrderSchema>;

// Only what a client may change. `status` isn't here: it moves through POST /orders/{id}/cancel.
// Built from the field schemas, since createOrderSchema.partial() would keep note's default.
export const updateOrderSchema = z
  .strictObject({ total: total.optional(), note: note.nullable().optional(), version: z.number().int().positive() })
  .refine((dto) => Object.keys(dto).length > 1, 'Nothing to update');
export type UpdateOrderDto = z.infer<typeof updateOrderSchema>;

export const listOrdersQuerySchema = z
  .strictObject({
    status: orderStatus.optional(),
    sort: z.enum(['-createdAt', 'createdAt']).default('-createdAt'),
    limit,
    cursor: cursor.optional(),
  })
  .refine((query) => !query.cursor || query.cursor[0] === query.sort, {
    path: ['cursor'],
    message: 'The cursor belongs to another sort',
  });
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;

// The allowlist of what leaves the API.
export const orderResponseSchema = z.object({
  id: z.uuid(),
  customerId: z.uuid(),
  status: orderStatus,
  total: z.number().int(),
  currency: z.string(),
  note: z.string().nullable(),
  version: z.number().int(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type OrderResponse = z.infer<typeof orderResponseSchema>;

export const orderPageSchema = z.object({
  items: z.array(orderResponseSchema),
  nextCursor: z.string().nullable().describe('Pass it back as `cursor`; null on the last page'),
});
export type OrderPage = z.infer<typeof orderPageSchema>;
