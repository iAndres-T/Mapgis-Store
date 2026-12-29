import { BillingCycle, Charge } from '@domain/model';
import { BillingCycleEntity, ChargeEntity } from '../entity';

export class BillingCyclePersistenceMapper {
  static toDomain(entity: BillingCycleEntity): BillingCycle {
    return BillingCycle.restore({
      id: entity.id,
      periodStart: entity.periodStart ?? null,
      closedAt: entity.closedAt,
      closedById: entity.closedById,
      totalAmount: entity.totalAmount,
      charges: (entity.charges ?? []).map((charge) =>
        Charge.restore({
          id: charge.id,
          billingCycleId: charge.billingCycleId,
          userId: charge.userId,
          amount: charge.amount,
        }),
      ),
    });
  }

  static toEntity(cycle: BillingCycle): BillingCycleEntity {
    const entity = new BillingCycleEntity();
    entity.id = cycle.id;
    entity.periodStart = cycle.periodStart;
    entity.closedAt = cycle.closedAt;
    entity.closedById = cycle.closedById;
    entity.totalAmount = cycle.totalAmount;
    entity.charges = cycle.charges.map((charge) => {
      const chargeEntity = new ChargeEntity();
      chargeEntity.id = charge.id;
      chargeEntity.billingCycleId = cycle.id;
      chargeEntity.userId = charge.userId;
      chargeEntity.amount = charge.amount;
      return chargeEntity;
    });
    return entity;
  }
}
