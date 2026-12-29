import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { WhatsAppPaymentReminderAdapter } from '@adapter/out/notification';
import { AdminSeedService, DatabaseModule } from '@adapter/out/postgres';
import {
  BcryptPasswordHasherAdapter,
  JwtTokenAdapter,
} from '@adapter/out/security';
import {
  CloudinaryImageStorageAdapter,
  NoopImageStorageAdapter,
} from '@adapter/out/storage';
import { CloudinaryConfig, JwtConfig } from '@common/config';
import { AppLoggerService } from '@common/logger';
import { JwtStrategy } from '@common/strategies';
import {
  DI_TOKENS,
  IBillingRepository,
  IHealthRepository,
  IImageStorage,
  IPasswordHasher,
  IPaymentReminder,
  IProductRepository,
  IPurchaseRepository,
  ITokenService,
  IUnitOfWork,
  IUserRepository,
} from '@domain/interface';
import {
  AuthenticateUseCase,
  CloseBillingCycleUseCase,
  GetServerHealthStatusUseCase,
  ManageClientsUseCase,
  ManageProductsUseCase,
  QueryBillingCyclesUseCase,
  QueryMyAccountUseCase,
  RegisterPurchaseUseCase,
} from '@domain/usecase';

@Module({
  imports: [
    DatabaseModule,
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow<JwtConfig>('jwt').secret,
      }),
    }),
  ],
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
      inject: [ConfigService, AppLoggerService],
      useFactory: (
        configService: ConfigService,
        logger: AppLoggerService,
      ): IImageStorage => {
        const config = configService.getOrThrow<CloudinaryConfig>('cloudinary');
        if (config.enabled) {
          return new CloudinaryImageStorageAdapter(config, logger);
        }
        return new NoopImageStorageAdapter(logger);
      },
    },
    {
      provide: DI_TOKENS.TOKEN_SERVICE,
      useClass: JwtTokenAdapter,
    },
    JwtStrategy,
    AdminSeedService,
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
      provide: AuthenticateUseCase,
      inject: [
        DI_TOKENS.USER_REPOSITORY,
        DI_TOKENS.PASSWORD_HASHER,
        DI_TOKENS.TOKEN_SERVICE,
        DI_TOKENS.UNIT_OF_WORK,
      ],
      useFactory: (
        users: IUserRepository,
        hasher: IPasswordHasher,
        tokens: ITokenService,
        uow: IUnitOfWork,
      ) => new AuthenticateUseCase(users, hasher, tokens, uow),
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
    PassportModule,
    JwtModule,
    JwtStrategy,
    GetServerHealthStatusUseCase,
    ManageProductsUseCase,
    ManageClientsUseCase,
    AuthenticateUseCase,
    RegisterPurchaseUseCase,
    QueryBillingCyclesUseCase,
    CloseBillingCycleUseCase,
    QueryMyAccountUseCase,
  ],
})
export class InstanceDomainModule {}
