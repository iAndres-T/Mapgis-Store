import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { isUUID } from 'class-validator';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { JwtConfig } from '@common/config';
import { DI_TOKENS, type IUserRepository } from '@domain/interface';
import { Role } from '@model/enum';
import { AuthUser } from '@model/interfaces';

interface JwtPayload {
  sub?: unknown;
  role?: unknown;
  pwdChange?: unknown;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    @Inject(DI_TOKENS.USER_REPOSITORY)
    private readonly users: IUserRepository,
  ) {
    const { secret } = configService.getOrThrow<JwtConfig>('jwt');
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUser> {
    if (
      typeof payload?.sub !== 'string' ||
      !isUUID(payload.sub) ||
      typeof payload.role !== 'string' ||
      !Object.values<string>(Role).includes(payload.role)
    ) {
      throw new UnauthorizedException('Token de acceso inválido o expirado');
    }

    const user = await this.users.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('Token de acceso inválido o expirado');
    }

    const isPwdChangeToken = payload.pwdChange === true;
    if (!isPwdChangeToken && user.mustChangePassword) {
      throw new UnauthorizedException(
        'Tu contraseña fue restablecida; debes iniciar sesión nuevamente',
      );
    }

    if (isPwdChangeToken && !user.mustChangePassword) {
      throw new UnauthorizedException(
        'El token temporal de primer ingreso ya no es válido',
      );
    }

    return {
      id: user.id,
      role: user.role,
      pwdChange: isPwdChangeToken,
    };
  }
}
