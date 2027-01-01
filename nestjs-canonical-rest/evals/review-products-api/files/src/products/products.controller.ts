import { Body, Controller, Delete, Get, Headers, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import {
  createProductSchema,
  listProductsSchema,
  updateProductSchema,
  type CreateProductDto,
  type ListProductsQuery,
  type UpdateProductDto,
} from './products.schemas.js';
import { ProductsService } from './products.service.js';

const id = { schema: z.uuid() };

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  list(@Query({ schema: listProductsSchema }) query: ListProductsQuery) {
    return this.products.list(query);
  }

  @Get(':id')
  findOne(@Param('id', id) productId: string) {
    return this.products.findOne(productId);
  }

  @Post()
  create(@Body({ schema: createProductSchema }) dto: CreateProductDto) {
    return this.products.create(dto);
  }

  /** Send the ETag of your last GET as If-Match to avoid overwriting someone else's change. */
  @Patch(':id')
  update(
    @Param('id', id) productId: string,
    @Body({ schema: updateProductSchema }) dto: UpdateProductDto,
    @Headers('if-match') ifMatch?: string,
  ) {
    return this.products.update(productId, dto, ifMatch);
  }

  @Post(':id/publish')
  @HttpCode(200)
  publish(@Param('id', id) productId: string) {
    return this.products.publish(productId);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', id) productId: string) {
    return this.products.remove(productId);
  }
}
