import { Injectable } from '@nestjs/common';
import { PurchaseSummary } from '@domain/interface';
import { QueryMyAccountUseCase } from '@domain/usecase';
import { UserResponse } from '@model/dto';
import { UserMapper } from '@model/mapper';

@Injectable()
export class QueryMyAccountHandler {
  constructor(private readonly queryMyAccountUseCase: QueryMyAccountUseCase) {}

  async getProfile(userId: string): Promise<UserResponse> {
    const user = await this.queryMyAccountUseCase.getProfile(userId);
    return UserMapper.toResponse(user);
  }

  listPurchases(userId: string): Promise<PurchaseSummary[]> {
    return this.queryMyAccountUseCase.listPurchases(userId);
  }
}
