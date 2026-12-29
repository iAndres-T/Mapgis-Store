import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';
import { AppLoggerService } from '@common/logger';

@Injectable()
export class HttpLoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: AppLoggerService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const { method, originalUrl } = request;
    const startedAt = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const durationMs = Date.now() - startedAt;
          this.logger.log(
            `${method} ${originalUrl} ${response.statusCode} - ${durationMs}ms`,
            'HTTP',
          );
        },
        error: () => {
          const durationMs = Date.now() - startedAt;
          this.logger.warn(
            `${method} ${originalUrl} FAILED - ${durationMs}ms`,
            'HTTP',
          );
        },
      }),
    );
  }
}
