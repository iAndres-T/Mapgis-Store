import { HttpStatus } from '@nestjs/common';
import { ResponseCode } from '@model/enum';
import { ResponseState } from '@model/interfaces';

export const ResponseStates = {
  OK: {
    status: HttpStatus.OK,
    code: ResponseCode.SUCCESS,
    message: 'Operación realizada con éxito',
  },
  CREATED: {
    status: HttpStatus.CREATED,
    code: ResponseCode.CREATED,
    message: 'Recurso creado con éxito',
  },
  BAD_REQUEST: {
    status: HttpStatus.BAD_REQUEST,
    code: ResponseCode.BAD_REQUEST,
    message: 'Solicitud inválida',
  },
  UNAUTHORIZED: {
    status: HttpStatus.UNAUTHORIZED,
    code: ResponseCode.UNAUTHORIZED,
    message: 'No autorizado',
  },
  FORBIDDEN: {
    status: HttpStatus.FORBIDDEN,
    code: ResponseCode.FORBIDDEN,
    message: 'No tienes permiso para esta acción',
  },
  NOT_FOUND: {
    status: HttpStatus.NOT_FOUND,
    code: ResponseCode.NOT_FOUND,
    message: 'Recurso no encontrado',
  },
  CONFLICT: {
    status: HttpStatus.CONFLICT,
    code: ResponseCode.CONFLICT,
    message: 'Conflicto con el estado actual del recurso',
  },
  UNPROCESSABLE_ENTITY: {
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    code: ResponseCode.UNPROCESSABLE_ENTITY,
    message: 'No se pudo procesar la operación por reglas de negocio',
  },
  TOO_MANY_REQUESTS: {
    status: HttpStatus.TOO_MANY_REQUESTS,
    code: ResponseCode.TOO_MANY_REQUESTS,
    message: 'Demasiados intentos, intenta más tarde',
  },
  INTERNAL_ERROR: {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    code: ResponseCode.INTERNAL_ERROR,
    message: 'Error interno del servidor',
  },
  SERVICE_UNAVAILABLE: {
    status: HttpStatus.SERVICE_UNAVAILABLE,
    code: ResponseCode.SERVICE_UNAVAILABLE,
    message: 'Servicio temporalmente no disponible',
  },
} as const satisfies Record<string, ResponseState>;
