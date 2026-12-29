import { Purchase, PurchaseItem } from '@domain/model';
import { PurchaseEntity, PurchaseItemEntity } from '../entity';

export class PurchasePersistenceMapper {
  static toDomain(entity: PurchaseEntity): Purchase {
    return Purchase.restore({
      id: entity.id,
      requestId: entity.requestId,
      userId: entity.userId,
      paymentMethod: entity.paymentMethod,
      status: entity.status,
      chargeId: entity.chargeId ?? null,
      createdAt: entity.createdAt,
      items: (entity.items ?? []).map(
        (item) =>
          new PurchaseItem(item.productId, item.quantity, item.unitPrice),
      ),
    });
  }

  static toEntity(purchase: Purchase): PurchaseEntity {
    const entity = new PurchaseEntity();
    entity.id = purchase.id;
    entity.requestId = purchase.requestId;
    entity.userId = purchase.userId;
    entity.paymentMethod = purchase.paymentMethod;
    entity.status = purchase.status;
    entity.total = purchase.total;
    entity.chargeId = purchase.chargeId;
    entity.createdAt = purchase.createdAt;
    entity.items = purchase.items.map((item) => {
      const itemEntity = new PurchaseItemEntity();
      itemEntity.purchaseId = purchase.id;
      itemEntity.productId = item.productId;
      itemEntity.quantity = item.quantity;
      itemEntity.unitPrice = item.unitPrice;
      return itemEntity;
    });
    return entity;
  }
}
