import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { appConfig, databaseConfig, validateEnv } from '@common/config';
import { AppLoggerService } from '@common/logger';

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig],
      validate: validateEnv,
    }),
  ],
  providers: [AppLoggerService],
  exports: [AppLoggerService],
})
export class AppConfigModule {}
