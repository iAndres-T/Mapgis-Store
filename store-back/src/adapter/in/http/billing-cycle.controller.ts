import { Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { CurrentUser, Roles } from '@common/decorators';
import { BillingCycleDetail } from '@domain/usecase';
import { CloseBillingCycleHandler } from '@handler/close-billing-cycle.handler';
import { QueryBillingCyclesHandler } from '@handler/query-billing-cycles.handler';
import { BillingCycleResponse } from '@model/dto';
import { Role } from '@model/enum';
import { type AuthUser } from '@model/interfaces';

@Controller('billing-cycles')
@Roles(Role.ADMIN)
export class BillingCycleController {
  constructor(
    private readonly closeBillingCycle: CloseBillingCycleHandler,
    private readonly billingCycles: QueryBillingCyclesHandler,
  ) {}

  @Post()
  close(@CurrentUser() admin: AuthUser): Promise<BillingCycleDetail> {
    return this.closeBillingCycle.execute(admin.id);
  }

  @Get()
  list(): Promise<BillingCycleResponse[]> {
    return this.billingCycles.list();
  }

  @Get(':id')
  getDetail(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<BillingCycleDetail> {
    return this.billingCycles.getDetail(id);
  }
}
