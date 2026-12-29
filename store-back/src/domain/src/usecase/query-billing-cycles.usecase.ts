import { ResourceNotFoundException } from '@domain/common';
import { IBillingRepository, IPaymentReminder } from '@domain/interface';
import { BillingCycle } from '@domain/model';

export interface ChargeNotice {
  chargeId: string;
  userId: string;
  userName: string;
  amount: number;
  whatsappLink: string | null;
}

export interface BillingCycleDetail {
  id: string;
  periodStart: Date | null;
  closedAt: Date;
  totalAmount: number;
  notices: ChargeNotice[];
}

export class QueryBillingCyclesUseCase {
  constructor(
    private readonly billing: IBillingRepository,
    private readonly reminders: IPaymentReminder,
  ) {}

  list(): Promise<BillingCycle[]> {
    return this.billing.findAll();
  }

  // Los links usan charges.amount (no users.debt, que ya está en 0) para poder regenerarlos después.
  async getDetail(id: string): Promise<BillingCycleDetail> {
    const cycle = await this.billing.findById(id);
    if (!cycle) throw new ResourceNotFoundException('Ciclo de cobro', id);

    const recipients = await this.billing.findChargeRecipients(id);
    return {
      id: cycle.id,
      periodStart: cycle.periodStart,
      closedAt: cycle.closedAt,
      totalAmount: cycle.totalAmount,
      notices: recipients.map((r) => ({
        chargeId: r.chargeId,
        userId: r.userId,
        userName: r.userName,
        amount: r.amount,
        whatsappLink: r.phone
          ? this.reminders.buildLink({
              name: r.userName,
              phone: r.phone,
              amount: r.amount,
              periodStart: cycle.periodStart,
              closedAt: cycle.closedAt,
            })
          : null,
      })),
    };
  }
}
