import { ResponseCode } from '@model/enum';

export interface ResponseState {
  status: number;
  code: ResponseCode;
  message: string;
}

export interface ApiResponse<T> {
  status: number;
  code: ResponseCode;
  message: string | string[];
  data: T;
  timestamp: string;
}
