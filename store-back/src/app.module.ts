import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import {
  BillingCycleController,
  ClientController,
  HealthController,
  MeController,
  ProductController,
  PurchaseController,
} from '@adapter/in/http';
import { DatabaseModule } from '@adapter/out/postgres';
import { GlobalExceptionFilter } from '@common/exceptions';
import { DevAuthGuard, RolesGuard } from '@common/guards';
import {
  HttpLoggingInterceptor,
  ResponseInterceptor,
} from '@common/interceptors';
import {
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
  imports: [AppConfigModule, DatabaseModule, InstanceDomainModule],
  controllers: [
    HealthController,
    ProductController,
    ClientController,
    PurchaseController,
    BillingCycleController,
    MeController,
  ],
  providers: [
    GetServerHealthStatusHandler,
    ManageProductsHandler,
    ManageClientsHandler,
    RegisterPurchaseHandler,
    CloseBillingCycleHandler,
    QueryBillingCyclesHandler,
    QueryMyAccountHandler,
    {
      provide: APP_GUARD,
      useClass: DevAuthGuard,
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
