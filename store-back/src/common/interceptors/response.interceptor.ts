import {
  CallHandler,
  ExecutionContext,
  HttpStatus,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Response } from 'express';
import { map, Observable } from 'rxjs';
import { ResponseStates } from '@common/response-states';
import { ApiResponse } from '@model/interfaces';

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<
  T,
  ApiResponse<T> | undefined
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiResponse<T> | undefined> {
    const response = context.switchToHttp().getResponse<Response>();

    return next.handle().pipe(
      map((data) => {
        if (response.statusCode === Number(HttpStatus.NO_CONTENT)) {
          return undefined;
        }

        const state =
          response.statusCode === Number(HttpStatus.CREATED)
            ? ResponseStates.CREATED
            : ResponseStates.OK;

        return {
          status: response.statusCode,
          code: state.code,
          message: state.message,
          data: (data === undefined ? null : data) as T,
          timestamp: new Date().toISOString(),
        };
      }),
    );
  }
}
