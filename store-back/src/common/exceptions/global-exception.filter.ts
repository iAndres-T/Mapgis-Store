import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { QueryFailedError } from 'typeorm';
import { AppLoggerService } from '@common/logger';
import { ResponseStates } from '@common/response-states';
import {
  AlreadyExistsException,
  BillingTooSoonException,
  DomainException,
  InsufficientStockException,
  InvalidCredentialsException,
  ResourceNotFoundException,
} from '@domain/common';
import { ResponseCode } from '@model/enum';
import { AppHttpException } from '@model/exceptions';
import { ApiResponse, ResponseState } from '@model/interfaces';

const DOMAIN_STATES: [
  new (...args: never[]) => DomainException,
  ResponseState,
][] = [
  [ResourceNotFoundException, ResponseStates.NOT_FOUND],
  [InvalidCredentialsException, ResponseStates.UNAUTHORIZED],
  [AlreadyExistsException, ResponseStates.CONFLICT],
  [InsufficientStockException, ResponseStates.CONFLICT],
  [BillingTooSoonException, ResponseStates.CONFLICT],
];

const PG_ERRORS: Record<string, { state: ResponseState; message: string }> = {
  '23505': {
    state: ResponseStates.CONFLICT,
    message: 'Ya existe un registro con esos datos',
  },
  '23514': {
    state: ResponseStates.UNPROCESSABLE_ENTITY,
    message: 'Los datos no cumplen una regla de integridad',
  },
};

const HTTP_STATUS_TO_CODE: Partial<Record<number, ResponseCode>> = {
  [HttpStatus.BAD_REQUEST]: ResponseCode.BAD_REQUEST,
  [HttpStatus.UNAUTHORIZED]: ResponseCode.UNAUTHORIZED,
  [HttpStatus.FORBIDDEN]: ResponseCode.FORBIDDEN,
  [HttpStatus.NOT_FOUND]: ResponseCode.NOT_FOUND,
  [HttpStatus.CONFLICT]: ResponseCode.CONFLICT,
  [HttpStatus.UNPROCESSABLE_ENTITY]: ResponseCode.UNPROCESSABLE_ENTITY,
  [HttpStatus.TOO_MANY_REQUESTS]: ResponseCode.TOO_MANY_REQUESTS,
  [HttpStatus.SERVICE_UNAVAILABLE]: ResponseCode.SERVICE_UNAVAILABLE,
};

interface ResolvedError {
  status: number;
  code: ResponseCode;
  message: string | string[];
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: AppLoggerService) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { status, code, message } = this.resolve(exception);

    if (status === Number(HttpStatus.INTERNAL_SERVER_ERROR)) {
      const trace = exception instanceof Error ? exception.stack : undefined;
      this.logger.error(
        exception instanceof Error ? exception.message : String(exception),
        trace,
        GlobalExceptionFilter.name,
      );
    }

    const payload: ApiResponse<null> = {
      status,
      code,
      message,
      data: null,
      timestamp: new Date().toISOString(),
    };

    host.switchToHttp().getResponse<Response>().status(status).json(payload);
  }

  private resolve(exception: unknown): ResolvedError {
    if (exception instanceof DomainException) {
      const match = DOMAIN_STATES.find(([type]) => exception instanceof type);
      const state = match?.[1] ?? ResponseStates.UNPROCESSABLE_ENTITY;
      return {
        status: state.status,
        code: state.code,
        message: exception.message,
      };
    }

    if (exception instanceof AppHttpException) {
      const body = exception.getResponse();
      const message =
        typeof body === 'object' && body !== null && 'message' in body
          ? (body.message as string | string[])
          : exception.message;
      return {
        status: exception.getStatus(),
        code: exception.code,
        message,
      };
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const message =
        typeof body === 'object' && body !== null && 'message' in body
          ? (body.message as string | string[])
          : exception.message;
      const code =
        HTTP_STATUS_TO_CODE[status] ??
        (status >= 500
          ? ResponseCode.INTERNAL_ERROR
          : ResponseCode.BAD_REQUEST);
      return { status, code, message };
    }

    if (exception instanceof QueryFailedError) {
      const code = (exception.driverError as { code?: string } | undefined)
        ?.code;
      const mapped = code ? PG_ERRORS[code] : undefined;
      if (mapped) {
        return {
          status: mapped.state.status,
          code: mapped.state.code,
          message: mapped.message,
        };
      }
    }

    return {
      status: ResponseStates.INTERNAL_ERROR.status,
      code: ResponseStates.INTERNAL_ERROR.code,
      message: ResponseStates.INTERNAL_ERROR.message,
    };
  }
}
