import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class LoginThrottlerGuard extends ThrottlerGuard {
  protected override getTracker(req: Record<string, unknown>): Promise<string> {
    const headers = req.headers as
      Record<string, string | string[] | undefined> | undefined;
    const forwarded = headers?.['x-forwarded-for'];
    const firstForwarded = Array.isArray(forwarded)
      ? forwarded[0]
      : forwarded?.split(',')[0];
    const clientIp =
      firstForwarded?.trim() ||
      (typeof req.ip === 'string' && req.ip.trim()) ||
      'unknown';

    const body = req.body as { userId?: unknown } | undefined;
    const userId =
      typeof body?.userId === 'string' && body.userId.trim().length > 0
        ? body.userId.trim()
        : 'anon';

    return Promise.resolve(`${clientIp}:${userId}`);
  }
}
