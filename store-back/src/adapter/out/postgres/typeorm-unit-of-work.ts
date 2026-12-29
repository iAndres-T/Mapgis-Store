import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { IUnitOfWork, TransactionalRepositories } from '@domain/interface';
import { TypeOrmBillingRepository } from './typeorm-billing.repository';
import { TypeOrmProductRepository } from './typeorm-product.repository';
import { TypeOrmPurchaseRepository } from './typeorm-purchase.repository';
import { TypeOrmUserRepository } from './typeorm-user.repository';

@Injectable()
export class TypeOrmUnitOfWork implements IUnitOfWork {
  constructor(private readonly dataSource: DataSource) {}

  run<T>(work: (repos: TransactionalRepositories) => Promise<T>): Promise<T> {
    return this.dataSource.transaction((manager) =>
      work({
        users: new TypeOrmUserRepository(manager),
        products: new TypeOrmProductRepository(manager),
        purchases: new TypeOrmPurchaseRepository(manager),
        billing: new TypeOrmBillingRepository(manager),
      }),
    );
  }
}
