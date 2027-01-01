import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { encodeCursor } from '../common/cursor.js';
import { preconditionFailed, type VersionPrecondition } from '../common/http-resource.js';
import { OrdersRepository, type Order } from './orders.repository.js';
import type { CreateOrderDto, ListOrdersQuery, OrderPage, OrderResponse, UpdateOrderDto } from './orders.schemas.js';

@Injectable()
export class OrdersService {
  constructor(private readonly orders: OrdersRepository) {}

  async create(dto: CreateOrderDto): Promise<OrderResponse> {
    return toResponse(await this.orders.insert(dto));
  }

  async findOne(id: string): Promise<OrderResponse> {
    return toResponse((await this.orders.find(id)) ?? notFound());
  }

  async list(query: ListOrdersQuery): Promise<OrderPage> {
    // One more than a page: if it comes back, there's a next page, and no COUNT(*) was needed.
    const rows = await this.orders.page(query);
    const items = rows.slice(0, query.limit);
    const last = items.at(-1);
    return {
      items: items.map(toResponse),
      nextCursor: rows.length > query.limit && last ? encodeCursor([query.sort, last.createdAt.getTime(), last.id]) : null,
    };
  }

  async update(id: string, { version, ...changes }: UpdateOrderDto, mayWrite: VersionPrecondition): Promise<OrderResponse> {
    const updated = mayWrite(version) ? await this.orders.updateAtVersion(id, version, changes) : undefined;
    if (updated) {
      return toResponse(updated);
    }
    // Nothing was written. Say why: gone, refused by If-Match, or changed by someone else.
    const current = (await this.orders.find(id)) ?? notFound();
    return mayWrite(current.version) ? versionConflict(version) : preconditionFailed();
  }

  async remove(id: string, mayWrite: VersionPrecondition): Promise<void> {
    const current = (await this.orders.find(id)) ?? notFound();
    if (!mayWrite(current.version)) {
      preconditionFailed();
    }
    if (!(await this.orders.deleteAtVersion(id, current.version))) {
      versionConflict(current.version);
    }
  }

  async cancel(id: string, mayWrite: VersionPrecondition): Promise<OrderResponse> {
    const current = (await this.orders.find(id)) ?? notFound();
    if (!mayWrite(current.version)) {
      preconditionFailed();
    }
    // Cancelling twice has the same effect as once, so a retry gets the order, not an error.
    if (current.status === 'cancelled') {
      return toResponse(current);
    }
    if (current.status === 'shipped') {
      throw new ConflictException('A shipped order cannot be cancelled', { errorCode: 'ORDER_ALREADY_SHIPPED' });
    }
    const cancelled = await this.orders.updateAtVersion(id, current.version, { status: 'cancelled' });
    return cancelled ? toResponse(cancelled) : versionConflict(current.version);
  }
}

function toResponse(order: Order): OrderResponse {
  return { ...order, createdAt: order.createdAt.toISOString(), updatedAt: order.updatedAt.toISOString() };
}

function notFound(): never {
  throw new NotFoundException('Order not found', { errorCode: 'ORDER_NOT_FOUND' });
}

function versionConflict(version: number): never {
  throw new ConflictException(`Order has changed since version ${version}`, { errorCode: 'VERSION_CONFLICT' });
}
