import { IBillingRepository } from './billing-repository.interface';
import { IProductRepository } from './product-repository.interface';
import { IPurchaseRepository } from './purchase-repository.interface';
import { IUserRepository } from './user-repository.interface';

export interface TransactionalRepositories {
  users: IUserRepository;
  products: IProductRepository;
  purchases: IPurchaseRepository;
  billing: IBillingRepository;
}

export interface IUnitOfWork {
  run<T>(work: (repos: TransactionalRepositories) => Promise<T>): Promise<T>;
}
