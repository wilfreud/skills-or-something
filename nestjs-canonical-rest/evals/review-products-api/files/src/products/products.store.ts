import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string;
  price: number;
  /** What we pay the supplier. Internal. */
  supplierCost: number;
  active: boolean;
  views: number;
  version: number;
  createdAt: Date;
}

export class DuplicateSkuError extends Error {
  constructor(readonly sku: string) {
    super(`duplicate key value violates unique constraint "products_sku_key"`);
  }
}

/** Stands in for the PostgreSQL repository. */
@Injectable()
export class ProductsStore {
  private readonly rows = new Map<string, Product>();

  async insert(values: Omit<Product, 'id' | 'createdAt' | 'version' | 'views' | 'active'>): Promise<Product> {
    if ([...this.rows.values()].some((row) => row.sku === values.sku)) {
      throw new DuplicateSkuError(values.sku);
    }
    const row = { ...values, id: randomUUID(), active: true, views: 0, version: 1, createdAt: new Date() };
    this.rows.set(row.id, row);
    return { ...row };
  }

  async findById(id: string): Promise<Product | undefined> {
    const row = this.rows.get(id);
    return row && { ...row };
  }

  /** SELECT ... ORDER BY created_at DESC OFFSET $1 LIMIT $2 */
  async find(active: boolean | undefined, offset: number, limit: number): Promise<Product[]> {
    return [...this.rows.values()]
      .filter((row) => active === undefined || row.active === active)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(offset, offset + limit);
  }

  async save(row: Product): Promise<Product> {
    this.rows.set(row.id, { ...row });
    return { ...row };
  }

  async delete(id: string): Promise<boolean> {
    return this.rows.delete(id);
  }
}
