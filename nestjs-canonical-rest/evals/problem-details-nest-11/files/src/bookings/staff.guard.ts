import { Injectable, UnauthorizedException, type CanActivate, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

@Injectable()
export class StaffGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const token = context.switchToHttp().getRequest<Request>().headers.authorization?.replace('Bearer ', '');
    if (token !== (process.env.STAFF_TOKEN ?? 'staff')) {
      throw new UnauthorizedException();
    }
    return true;
  }
}
