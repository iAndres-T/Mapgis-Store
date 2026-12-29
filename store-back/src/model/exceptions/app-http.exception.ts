import { HttpException } from '@nestjs/common';
import { ResponseCode } from '@model/enum';
import { ResponseState } from '@model/interfaces';

export class AppHttpException extends HttpException {
  readonly code: ResponseCode;

  constructor(state: ResponseState, customMessage?: string | string[]) {
    const message = customMessage ?? state.message;
    super({ code: state.code, message }, state.status);
    this.code = state.code;
  }
}
