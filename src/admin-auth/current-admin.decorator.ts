import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import type { AdminTokenPayload } from './admin-auth.guard';

export const CurrentAdmin = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AdminTokenPayload => {
    const request = ctx
      .switchToHttp()
      .getRequest<Request & { user?: AdminTokenPayload }>();

    if (!request.user) {
      throw new UnauthorizedException('Missing admin token');
    }
    return request.user;
  },
);
