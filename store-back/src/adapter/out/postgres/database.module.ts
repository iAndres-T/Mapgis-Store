import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { DI_TOKENS } from '@domain/interface';
import {
  BillingCycleEntity,
  ChargeEntity,
  ProductEntity,
  PurchaseEntity,
  PurchaseItemEntity,
  UserEntity,
} from './entity';
import { buildTypeOrmConfig } from './typeorm.config';
import { TypeOrmBillingRepository } from './typeorm-billing.repository';
import { TypeOrmHealthRepository } from './typeorm-health.repository';
import { TypeOrmProductRepository } from './typeorm-product.repository';
import { TypeOrmPurchaseRepository } from './typeorm-purchase.repository';
import { TypeOrmUnitOfWork } from './typeorm-unit-of-work';
import { TypeOrmUserRepository } from './typeorm-user.repository';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: buildTypeOrmConfig,
    }),
    TypeOrmModule.forFeature([
      UserEntity,
      ProductEntity,
      PurchaseEntity,
      PurchaseItemEntity,
      BillingCycleEntity,
      ChargeEntity,
    ]),
  ],
  providers: [
    {
      provide: DI_TOKENS.HEALTH_REPOSITORY,
      useClass: TypeOrmHealthRepository,
    },
    {
      provide: DI_TOKENS.UNIT_OF_WORK,
      useClass: TypeOrmUnitOfWork,
    },
    {
      provide: DI_TOKENS.USER_REPOSITORY,
      inject: [DataSource],
      useFactory: (dataSource: DataSource) =>
        new TypeOrmUserRepository(dataSource.manager),
    },
    {
      provide: DI_TOKENS.PRODUCT_REPOSITORY,
      inject: [DataSource],
      useFactory: (dataSource: DataSource) =>
        new TypeOrmProductRepository(dataSource.manager),
    },
    {
      provide: DI_TOKENS.PURCHASE_REPOSITORY,
      inject: [DataSource],
      useFactory: (dataSource: DataSource) =>
        new TypeOrmPurchaseRepository(dataSource.manager),
    },
    {
      provide: DI_TOKENS.BILLING_REPOSITORY,
      inject: [DataSource],
      useFactory: (dataSource: DataSource) =>
        new TypeOrmBillingRepository(dataSource.manager),
    },
  ],
  exports: [
    DI_TOKENS.HEALTH_REPOSITORY,
    DI_TOKENS.UNIT_OF_WORK,
    DI_TOKENS.USER_REPOSITORY,
    DI_TOKENS.PRODUCT_REPOSITORY,
    DI_TOKENS.PURCHASE_REPOSITORY,
    DI_TOKENS.BILLING_REPOSITORY,
  ],
})
export class DatabaseModule {}
