import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import {
  adminSeedConfig,
  appConfig,
  cloudinaryConfig,
  databaseConfig,
  jwtConfig,
  throttleConfig,
  validateEnv,
} from '@common/config';
import { AppLoggerService } from '@common/logger';

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [
        appConfig,
        databaseConfig,
        jwtConfig,
        throttleConfig,
        adminSeedConfig,
        cloudinaryConfig,
      ],
      validate: validateEnv,
    }),
  ],
  providers: [AppLoggerService],
  exports: [AppLoggerService],
})
export class AppConfigModule {}
