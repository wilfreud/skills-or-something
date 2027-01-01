import { z } from 'zod';

export const createProductSchema = z.object({
  sku: z.string().trim().min(3).max(32),
  name: z.string().trim().min(1).max(200),
  description: z.string().max(5000).default(''),
  price: z.number().int().positive(),
  supplierCost: z.number().int().positive(),
});
export type CreateProductDto = z.infer<typeof createProductSchema>;

export const updateProductSchema = createProductSchema.partial();
export type UpdateProductDto = z.infer<typeof updateProductSchema>;

export const listProductsSchema = z.object({
  active: z.coerce.boolean().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type ListProductsQuery = z.infer<typeof listProductsSchema>;
