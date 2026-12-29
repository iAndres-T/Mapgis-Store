import { ResourceNotFoundException } from '@domain/common';
import {
  IPurchaseRepository,
  IUserRepository,
  PurchaseSummary,
} from '@domain/interface';
import { User } from '@domain/model';

export class QueryMyAccountUseCase {
  constructor(
    private readonly users: IUserRepository,
    private readonly purchases: IPurchaseRepository,
  ) {}

  async getProfile(userId: string): Promise<User> {
    const user = await this.users.findById(userId);
    if (!user) throw new ResourceNotFoundException('Usuario', userId);
    return user;
  }

  listPurchases(userId: string): Promise<PurchaseSummary[]> {
    return this.purchases.findSummariesByUser(userId);
  }
}
