import { BillingPolicy } from '@domain/common';
import { IUnitOfWork } from '@domain/interface';
import { BillingCycle } from '@domain/model';
import {
  BillingCycleDetail,
  QueryBillingCyclesUseCase,
} from './query-billing-cycles.usecase';

export class CloseBillingCycleUseCase {
  constructor(
    private readonly uow: IUnitOfWork,
    private readonly cycles: QueryBillingCyclesUseCase,
  ) {}

  async execute(adminId: string): Promise<BillingCycleDetail> {
    const cycle = await this.uow.run(async ({ users, purchases, billing }) => {
      await billing.lockForClosing();

      // Se toma después del lock para que un cierre concurrente vea el closed_at del anterior.
      const now = new Date();
      const previousClosedAt = await billing.findLastClosedAt();
      BillingPolicy.ensureCanClose(previousClosedAt, now);

      const closedCycle = BillingCycle.close({
        closedById: adminId,
        previousClosedAt,
        debtors: await users.findDebtorsForUpdate(),
        now,
      });
      await billing.save(closedCycle);

      for (const charge of closedCycle.charges) {
        await purchases.settlePending(charge.userId, charge.id);
      }
      await users.resetDebt(closedCycle.charges.map((charge) => charge.userId));
      return closedCycle;
    });

    return this.cycles.getDetail(cycle.id);
  }
}
