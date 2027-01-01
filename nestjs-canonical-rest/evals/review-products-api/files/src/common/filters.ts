import { Catch, HttpException, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { DuplicateSkuError } from '../products/products.store.js';

@Catch(DuplicateSkuError)
export class DuplicateSkuFilter implements ExceptionFilter {
  catch(error: DuplicateSkuError, host: ArgumentsHost) {
    host.switchToHttp().getResponse<Response>().status(409).type('application/problem+json')
      .json({ type: 'about:blank', title: 'Conflict', status: 409, detail: `SKU ${error.sku} already exists` });
  }
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const status = error instanceof HttpException ? error.getStatus() : 500;
    const detail = error instanceof Error ? error.message : String(error);
    response.status(status).type('application/problem+json').json({ type: 'about:blank', title: 'Error', status, detail });
  }
}
