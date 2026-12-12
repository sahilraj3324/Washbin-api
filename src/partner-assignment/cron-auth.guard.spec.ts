import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CronAuthGuard } from './cron-auth.guard';

function contextWithAuthorization(authorization?: string): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ headers: { authorization } }),
    }),
  } as unknown as ExecutionContext;
}

describe('CronAuthGuard', () => {
  it('fails closed when CRON_SECRET is not configured', () => {
    const guard = new CronAuthGuard(new ConfigService({}));

    expect(() =>
      guard.canActivate(contextWithAuthorization('Bearer anything')),
    ).toThrow(UnauthorizedException);
  });

  it('rejects missing and incorrect bearer credentials', () => {
    const guard = new CronAuthGuard(
      new ConfigService({ CRON_SECRET: 'expected-secret' }),
    );

    expect(() => guard.canActivate(contextWithAuthorization())).toThrow(
      UnauthorizedException,
    );
    expect(() =>
      guard.canActivate(contextWithAuthorization('Bearer wrong-secret')),
    ).toThrow(UnauthorizedException);
  });

  it('accepts the configured cron bearer secret', () => {
    const guard = new CronAuthGuard(
      new ConfigService({ CRON_SECRET: 'expected-secret' }),
    );

    expect(
      guard.canActivate(contextWithAuthorization('Bearer expected-secret')),
    ).toBe(true);
  });
});
