import { Injectable } from '@nestjs/common';
import { BillingCycleDetail, CloseBillingCycleUseCase } from '@domain/usecase';

@Injectable()
export class CloseBillingCycleHandler {
  constructor(
    private readonly closeBillingCycleUseCase: CloseBillingCycleUseCase,
  ) {}

  execute(adminId: string): Promise<BillingCycleDetail> {
    return this.closeBillingCycleUseCase.execute(adminId);
  }
}
