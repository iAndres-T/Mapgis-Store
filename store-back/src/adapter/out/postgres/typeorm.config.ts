import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { DatabaseConfig } from '@common/config';

export function buildTypeOrmConfig(
  configService: ConfigService,
): TypeOrmModuleOptions {
  const db = configService.getOrThrow<DatabaseConfig>('database');

  return {
    type: 'postgres',
    host: db.host,
    port: db.port,
    schema: db.schema,
    database: db.name,
    username: db.user,
    password: db.password,
    autoLoadEntities: true,
    synchronize: db.synchronize,
  };
}
