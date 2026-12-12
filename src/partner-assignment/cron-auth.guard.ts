import { timingSafeEqual } from 'node:crypto';
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

/**
 * Protects server-to-server scheduling endpoints.
 *
 * Vercel cron sends `Authorization: Bearer <CRON_SECRET>` when CRON_SECRET is
 * configured for the project. Failing closed when it is absent is important:
 * a deployment mistake must not turn matching controls into public routes.
 */
@Injectable()
export class CronAuthGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const expected = this.config.get<string>('CRON_SECRET');
    const request = context.switchToHttp().getRequest<Request>();
    const supplied = this.extractBearerToken(request);

    if (!expected || !supplied || !this.matches(supplied, expected)) {
      throw new UnauthorizedException('Invalid cron credentials');
    }

    return true;
  }

  private extractBearerToken(request: Request): string | undefined {
    const [scheme, token] = request.headers.authorization?.split(' ') ?? [];
    return scheme === 'Bearer' ? token : undefined;
  }

  private matches(supplied: string, expected: string): boolean {
    const suppliedBuffer = Buffer.from(supplied);
    const expectedBuffer = Buffer.from(expected);

    return (
      suppliedBuffer.length === expectedBuffer.length &&
      timingSafeEqual(suppliedBuffer, expectedBuffer)
    );
  }
}
