import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AdminSeedConfig } from '@common/config';
import { AppLoggerService } from '@common/logger';
import {
  DI_TOKENS,
  type IPasswordHasher,
  type IUserRepository,
} from '@domain/interface';
import { Role, User } from '@domain/model';

@Injectable()
export class AdminSeedService implements OnApplicationBootstrap {
  constructor(
    @Inject(DI_TOKENS.USER_REPOSITORY)
    private readonly users: IUserRepository,
    @Inject(DI_TOKENS.PASSWORD_HASHER)
    private readonly hasher: IPasswordHasher,
    private readonly configService: ConfigService,
    private readonly logger: AppLoggerService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const admins = await this.users.findAll(Role.ADMIN);
    if (admins.length > 0) {
      return;
    }

    const { name, password } =
      this.configService.getOrThrow<AdminSeedConfig>('adminSeed');

    if (await this.users.existsByName(name)) {
      this.logger.warn(
        `No se pudo crear el administrador inicial porque ya existe un usuario activo llamado '${name}'`,
        AdminSeedService.name,
      );
      return;
    }

    let admin: User;
    if (password) {
      User.validateNewPassword(password);
      const hash = await this.hasher.hash(password);
      admin = User.createSeedAdmin(name, hash);
      this.logger.log(
        `Administrador inicial '${name}' creado con contraseña configurada`,
        AdminSeedService.name,
      );
    } else {
      const hash = await this.hasher.hash(User.DEFAULT_PASSWORD);
      admin = User.create(name, Role.ADMIN, hash);
      this.logger.log(
        `Administrador inicial '${name}' creado con contraseña por defecto (primer ingreso obligatorio)`,
        AdminSeedService.name,
      );
    }

    await this.users.save(admin);
  }
}
