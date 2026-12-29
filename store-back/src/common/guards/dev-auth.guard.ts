import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { isUUID } from 'class-validator';
import { IS_PUBLIC_KEY } from '@common/decorators';
import { Role } from '@model/enum';
import { AuthenticatedRequest } from '@model/interfaces';

// TEMPORAL: identifica al usuario por headers mientras se integra JWT. Se reemplaza por JwtAuthGuard.
@Injectable()
export class DevAuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const id = request.header('x-user-id');
    const role = request.header('x-user-role') ?? Role.CLIENT;

    if (!id || !isUUID(id) || !Object.values<string>(Role).includes(role)) {
      throw new UnauthorizedException(
        'Envía los headers x-user-id (uuid) y x-user-role (ADMIN | CLIENT)',
      );
    }

    request.user = { id, role: role as Role };
    return true;
  }
}
