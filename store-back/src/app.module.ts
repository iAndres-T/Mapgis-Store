import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import {
  AuthController,
  BillingCycleController,
  ClientController,
  HealthController,
  MeController,
  ProductController,
  PurchaseController,
} from '@adapter/in/http';
import { DatabaseModule } from '@adapter/out/postgres';
import { ThrottleConfig } from '@common/config';
import { GlobalExceptionFilter } from '@common/exceptions';
import { JwtAuthGuard, PasswordChangeGuard, RolesGuard } from '@common/guards';
import {
  HttpLoggingInterceptor,
  ResponseInterceptor,
} from '@common/interceptors';
import {
  AuthenticateHandler,
  CloseBillingCycleHandler,
  GetServerHealthStatusHandler,
  ManageClientsHandler,
  ManageProductsHandler,
  QueryBillingCyclesHandler,
  QueryMyAccountHandler,
  RegisterPurchaseHandler,
} from '@handler/index';
import { AppConfigModule } from './config.module';
import { InstanceDomainModule } from './instance-domain.module';

@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    InstanceDomainModule,
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const { loginLimit, loginTtlMs } =
          configService.getOrThrow<ThrottleConfig>('throttle');
        return {
          errorMessage:
            'Demasiados intentos de inicio de sesión, intenta más tarde',
          throttlers: [
            {
              name: 'login',
              ttl: loginTtlMs,
              limit: loginLimit,
            },
          ],
        };
      },
    }),
  ],
  controllers: [
    HealthController,
    AuthController,
    ProductController,
    ClientController,
    PurchaseController,
    BillingCycleController,
    MeController,
  ],
  providers: [
    GetServerHealthStatusHandler,
    AuthenticateHandler,
    ManageProductsHandler,
    ManageClientsHandler,
    RegisterPurchaseHandler,
    CloseBillingCycleHandler,
    QueryBillingCyclesHandler,
    QueryMyAccountHandler,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PasswordChangeGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: HttpLoggingInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
  ],
})
export class AppModule {}
