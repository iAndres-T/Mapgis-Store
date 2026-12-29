import { Request } from 'express';
import { Role } from '@model/enum';

export interface AuthUser {
  id: string;
  role: Role;
  pwdChange?: boolean;
}

export type AuthenticatedRequest = Request & { user: AuthUser };
