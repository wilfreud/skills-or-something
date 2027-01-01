import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { CreateOrderDto, ListOrdersQuery, OrderResponse } from './orders.schemas.js';

export interface Order {
  id: string;
  customerId: string;
  status: OrderResponse['status'];
  total: number;
  currency: string;
  note: string | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

/** In memory, to be replaced by the project's ORM. Each method is ONE statement: that is what makes it safe. */
@Injectable()
export class OrdersRepository {
  private readonly rows = new Map<string, Order>();

  async insert(dto: CreateOrderDto): Promise<Order> {
    const now = new Date();
    const order: Order = { ...dto, id: randomUUID(), status: 'pending', version: 1, createdAt: now, updatedAt: now };
    this.rows.set(order.id, order);
    return order;
  }

  async find(id: string): Promise<Order | undefined> {
    return this.rows.get(id);
  }

  /** UPDATE ... SET ..., version = version + 1 WHERE id = $1 AND version = $2 RETURNING * */
  async updateAtVersion(id: string, version: number, changes: Partial<Order>): Promise<Order | undefined> {
    const row = this.rows.get(id);
    if (row?.version !== version) {
      return undefined;
    }
    const updated = { ...row, ...changes, version: version + 1, updatedAt: new Date() };
    this.rows.set(id, updated);
    return updated;
  }

  /** DELETE ... WHERE id = $1 AND version = $2 */
  async deleteAtVersion(id: string, version: number): Promise<boolean> {
    return this.rows.get(id)?.version === version && this.rows.delete(id);
  }

  /** WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT limit + 1 */
  async page({ status, sort, limit, cursor }: ListOrdersQuery): Promise<Order[]> {
    const direction = sort === 'createdAt' ? 1 : -1;
    const compare = (a: [number, string], b: [number, string]) => direction * (a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
    const key = (order: Order): [number, string] => [order.createdAt.getTime(), order.id];
    return [...this.rows.values()]
      .filter((order) => !status || order.status === status)
      .filter((order) => !cursor || compare(key(order), [Number(cursor[1]), cursor[2]]) > 0)
      .sort((a, b) => compare(key(a), key(b)))
      .slice(0, limit + 1);
  }
}
