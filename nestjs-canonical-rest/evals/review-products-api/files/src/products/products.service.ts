import { ConflictException, Injectable, NotFoundException, PreconditionFailedException } from '@nestjs/common';
import type { CreateProductDto, ListProductsQuery, UpdateProductDto } from './products.schemas.js';
import { ProductsStore } from './products.store.js';

@Injectable()
export class ProductsService {
  constructor(private readonly store: ProductsStore) {}

  create(dto: CreateProductDto) {
    return this.store.insert(dto);
  }

  async findOne(id: string) {
    const product = await this.store.findById(id);
    if (!product) {
      throw new NotFoundException('Product not found', { errorCode: 'PRODUCT_NOT_FOUND' });
    }
    return product;
  }

  async list({ active, page, limit }: ListProductsQuery) {
    const items = await this.store.find(active, (page - 1) * limit, limit);
    return { items, page, limit };
  }

  async update(id: string, dto: UpdateProductDto, ifMatch?: string) {
    const product = await this.findOne(id);
    if (ifMatch && ifMatch !== `"${product.version}"`) {
      throw new PreconditionFailedException('Product has changed', { errorCode: 'PRECONDITION_FAILED' });
    }
    return this.store.save({ ...product, ...dto, version: product.version + 1 });
  }

  async publish(id: string) {
    const product = await this.findOne(id);
    if (product.active) {
      throw new ConflictException('Product is already published', { errorCode: 'ALREADY_PUBLISHED' });
    }
    return this.store.save({ ...product, active: true, version: product.version + 1 });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.store.delete(id);
  }
}
