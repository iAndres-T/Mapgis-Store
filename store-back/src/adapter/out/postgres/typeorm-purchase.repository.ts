import { EntityManager, Repository } from 'typeorm';
import { IPurchaseRepository, PurchaseSummary } from '@domain/interface';
import { PaymentMethod, PaymentStatus, Purchase } from '@domain/model';
import { PurchaseEntity } from './entity';
import { PurchasePersistenceMapper } from './mapper';

export class TypeOrmPurchaseRepository implements IPurchaseRepository {
  private readonly repo: Repository<PurchaseEntity>;

  constructor(private readonly manager: EntityManager) {
    this.repo = manager.getRepository(PurchaseEntity);
  }

  async findByRequestId(requestId: string): Promise<Purchase | null> {
    const entity = await this.repo.findOne({
      where: { requestId },
      relations: { items: true },
    });

    return entity ? PurchasePersistenceMapper.toDomain(entity) : null;
  }

  async save(purchase: Purchase): Promise<void> {
    await this.repo.save(PurchasePersistenceMapper.toEntity(purchase));
  }

  async settlePending(userId: string, chargeId: string): Promise<void> {
    await this.repo
      .createQueryBuilder()
      .update(PurchaseEntity)
      .set({
        status: PaymentStatus.SETTLED,
        chargeId,
      })
      .where(
        'user_id = :userId AND payment_method = :method AND status = :status AND charge_id IS NULL',
        {
          userId,
          method: PaymentMethod.ON_CREDIT,
          status: PaymentStatus.PENDING,
        },
      )
      .execute();
  }

  async findSummariesByUser(userId: string): Promise<PurchaseSummary[]> {
    const entities = await this.repo
      .createQueryBuilder('purchase')
      .withDeleted()
      .leftJoinAndSelect('purchase.items', 'item')
      .leftJoinAndSelect('item.product', 'product')
      .where('purchase.userId = :userId', { userId })
      .orderBy('purchase.createdAt', 'DESC')
      .getMany();

    return entities.map((purchase) => ({
      id: purchase.id,
      createdAt: purchase.createdAt,
      paymentMethod: purchase.paymentMethod,
      status: purchase.status,
      total: purchase.total,
      items: (purchase.items ?? []).map((item) => ({
        productId: item.productId,
        productName: item.product?.name ?? item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      })),
    }));
  }
}
