import { Injectable } from '@nestjs/common';
import { BillingCycleDetail, QueryBillingCyclesUseCase } from '@domain/usecase';
import { BillingCycleResponse } from '@model/dto';
import { BillingCycleMapper } from '@model/mapper';

@Injectable()
export class QueryBillingCyclesHandler {
  constructor(
    private readonly queryBillingCyclesUseCase: QueryBillingCyclesUseCase,
  ) {}

  async list(): Promise<BillingCycleResponse[]> {
    const cycles = await this.queryBillingCyclesUseCase.list();
    return cycles.map((cycle) => BillingCycleMapper.toResponse(cycle));
  }

  getDetail(id: string): Promise<BillingCycleDetail> {
    return this.queryBillingCyclesUseCase.getDetail(id);
  }
}
