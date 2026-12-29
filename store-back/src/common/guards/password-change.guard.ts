import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ALLOW_PASSWORD_CHANGE_KEY, IS_PUBLIC_KEY } from '@common/decorators';
import { AuthenticatedRequest } from '@model/interfaces';

@Injectable()
export class PasswordChangeGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const allowPasswordChange = this.reflector.getAllAndOverride<boolean>(
      ALLOW_PASSWORD_CHANGE_KEY,
      [context.getHandler(), context.getClass()],
    );

    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!user) return false;

    if (user.pwdChange === true && !allowPasswordChange) {
      throw new ForbiddenException(
        'Debes completar el cambio de contraseña antes de continuar',
      );
    }

    if (allowPasswordChange && !user.pwdChange) {
      throw new ForbiddenException(
        'Este endpoint solo está disponible durante el primer ingreso',
      );
    }

    return true;
  }
}
