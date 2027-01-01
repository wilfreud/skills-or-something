import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, Req, Res, SerializeOptions } from '@nestjs/common';
import { ApiConsumes, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse } from '@nestjs/swagger';
import { ApiProblem } from '../common/api-problem.decorator.js';
import { ApiIfMatch, createdLocation, IfMatch, type VersionPrecondition } from '../common/http-resource.js';
import {
  createOrderSchema,
  listOrdersQuerySchema,
  orderId,
  orderPageSchema,
  orderResponseSchema,
  updateOrderSchema,
  type CreateOrderDto,
  type ListOrdersQuery,
  type UpdateOrderDto,
} from './orders.schemas.js';
import { OrdersService } from './orders.service.js';

const id = { schema: orderId };

@Controller('orders')
@SerializeOptions({ schema: orderResponseSchema })
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  @SerializeOptions({ schema: orderPageSchema })
  @ApiOkResponse({ standardSchema: orderPageSchema })
  @ApiProblem(400)
  list(@Query({ schema: listOrdersQuerySchema }) query: ListOrdersQuery) {
    return this.ordersService.list(query);
  }

  @Post()
  @ApiCreatedResponse({ standardSchema: orderResponseSchema, headers: { Location: { schema: { type: 'string' } } } })
  @ApiProblem(400)
  async create(
    @Body({ schema: createOrderSchema }) dto: CreateOrderDto,
    @Req() request: { originalUrl?: string; url: string },
    @Res({ passthrough: true }) response: { header(name: string, value: string): unknown },
  ) {
    const order = await this.ordersService.create(dto);
    response.header('Location', createdLocation(request, order.id));
    return order;
  }

  @Get(':id')
  @ApiOkResponse({ standardSchema: orderResponseSchema, headers: { ETag: { schema: { type: 'string' } } } })
  @ApiProblem(400, 404)
  findOne(@Param('id', id) orderId: string) {
    return this.ordersService.findOne(orderId);
  }

  @Patch(':id')
  @ApiConsumes('application/json', 'application/merge-patch+json')
  @ApiOkResponse({ standardSchema: orderResponseSchema })
  @ApiIfMatch()
  @ApiProblem(400, 404, 409, 412)
  update(
    @Param('id', id) orderId: string,
    @Body({ schema: updateOrderSchema }) dto: UpdateOrderDto,
    @IfMatch() mayWrite: VersionPrecondition,
  ) {
    return this.ordersService.update(orderId, dto, mayWrite);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiIfMatch()
  @ApiProblem(400, 404, 409, 412)
  remove(@Param('id', id) orderId: string, @IfMatch() mayWrite: VersionPrecondition) {
    return this.ordersService.remove(orderId, mayWrite);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  @ApiOkResponse({ standardSchema: orderResponseSchema })
  @ApiIfMatch()
  @ApiProblem(400, 404, 409, 412)
  cancel(@Param('id', id) orderId: string, @IfMatch() mayWrite: VersionPrecondition) {
    return this.ordersService.cancel(orderId, mayWrite);
  }
}
