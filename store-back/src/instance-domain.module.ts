import { Module } from '@nestjs/common';
import { WhatsAppPaymentReminderAdapter } from '@adapter/out/notification';
import { DatabaseModule } from '@adapter/out/postgres';
import { BcryptPasswordHasherAdapter } from '@adapter/out/security';
import { NoopImageStorageAdapter } from '@adapter/out/storage';
import {
  DI_TOKENS,
  IBillingRepository,
  IHealthRepository,
  IImageStorage,
  IPasswordHasher,
  IPaymentReminder,
  IProductRepository,
  IPurchaseRepository,
  IUnitOfWork,
  IUserRepository,
} from '@domain/interface';
import {
  CloseBillingCycleUseCase,
  GetServerHealthStatusUseCase,
  ManageClientsUseCase,
  ManageProductsUseCase,
  QueryBillingCyclesUseCase,
  QueryMyAccountUseCase,
  RegisterPurchaseUseCase,
} from '@domain/usecase';

@Module({
  imports: [DatabaseModule],
  providers: [
    {
      provide: DI_TOKENS.PASSWORD_HASHER,
      useClass: BcryptPasswordHasherAdapter,
    },
    {
      provide: DI_TOKENS.PAYMENT_REMINDER,
      useClass: WhatsAppPaymentReminderAdapter,
    },
    {
      provide: DI_TOKENS.IMAGE_STORAGE,
      useClass: NoopImageStorageAdapter,
    },
    {
      provide: GetServerHealthStatusUseCase,
      inject: [DI_TOKENS.HEALTH_REPOSITORY],
      useFactory: (healthRepository: IHealthRepository) =>
        new GetServerHealthStatusUseCase(healthRepository),
    },
    {
      provide: ManageProductsUseCase,
      inject: [
        DI_TOKENS.PRODUCT_REPOSITORY,
        DI_TOKENS.IMAGE_STORAGE,
        DI_TOKENS.UNIT_OF_WORK,
      ],
      useFactory: (
        products: IProductRepository,
        images: IImageStorage,
        uow: IUnitOfWork,
      ) => new ManageProductsUseCase(products, images, uow),
    },
    {
      provide: ManageClientsUseCase,
      inject: [
        DI_TOKENS.USER_REPOSITORY,
        DI_TOKENS.PASSWORD_HASHER,
        DI_TOKENS.UNIT_OF_WORK,
      ],
      useFactory: (
        users: IUserRepository,
        hasher: IPasswordHasher,
        uow: IUnitOfWork,
      ) => new ManageClientsUseCase(users, hasher, uow),
    },
    {
      provide: RegisterPurchaseUseCase,
      inject: [DI_TOKENS.UNIT_OF_WORK],
      useFactory: (uow: IUnitOfWork) => new RegisterPurchaseUseCase(uow),
    },
    {
      provide: QueryBillingCyclesUseCase,
      inject: [DI_TOKENS.BILLING_REPOSITORY, DI_TOKENS.PAYMENT_REMINDER],
      useFactory: (billing: IBillingRepository, reminders: IPaymentReminder) =>
        new QueryBillingCyclesUseCase(billing, reminders),
    },
    {
      provide: CloseBillingCycleUseCase,
      inject: [DI_TOKENS.UNIT_OF_WORK, QueryBillingCyclesUseCase],
      useFactory: (uow: IUnitOfWork, cycles: QueryBillingCyclesUseCase) =>
        new CloseBillingCycleUseCase(uow, cycles),
    },
    {
      provide: QueryMyAccountUseCase,
      inject: [DI_TOKENS.USER_REPOSITORY, DI_TOKENS.PURCHASE_REPOSITORY],
      useFactory: (users: IUserRepository, purchases: IPurchaseRepository) =>
        new QueryMyAccountUseCase(users, purchases),
    },
  ],
  exports: [
    GetServerHealthStatusUseCase,
    ManageProductsUseCase,
    ManageClientsUseCase,
    RegisterPurchaseUseCase,
    QueryBillingCyclesUseCase,
    CloseBillingCycleUseCase,
    QueryMyAccountUseCase,
  ],
})
export class InstanceDomainModule {}
