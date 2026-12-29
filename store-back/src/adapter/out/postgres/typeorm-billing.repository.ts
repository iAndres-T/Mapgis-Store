import { EntityManager, Repository } from 'typeorm';
import { ChargeRecipient, IBillingRepository } from '@domain/interface';
import { BillingCycle } from '@domain/model';
import { BillingCycleEntity, ChargeEntity } from './entity';
import { BillingCyclePersistenceMapper } from './mapper';

const BILLING_CLOSE_LOCK_KEY_1 = 202604;
const BILLING_CLOSE_LOCK_KEY_2 = 1;

interface ChargeRecipientRow {
  chargeId: string;
  userId: string;
  userName: string;
  phone: string | null;
  amount: string | number;
}

export class TypeOrmBillingRepository implements IBillingRepository {
  private readonly repo: Repository<BillingCycleEntity>;

  constructor(private readonly manager: EntityManager) {
    this.repo = manager.getRepository(BillingCycleEntity);
  }

  async lockForClosing(): Promise<void> {
    await this.manager.query('SELECT pg_advisory_xact_lock($1, $2)', [
      BILLING_CLOSE_LOCK_KEY_1,
      BILLING_CLOSE_LOCK_KEY_2,
    ]);
  }

  async findLastClosedAt(): Promise<Date | null> {
    const latest = await this.repo.findOne({
      where: {},
      order: { closedAt: 'DESC' },
      select: { closedAt: true },
    });

    return latest?.closedAt ?? null;
  }

  async save(cycle: BillingCycle): Promise<void> {
    await this.repo.save(BillingCyclePersistenceMapper.toEntity(cycle));
  }

  async findById(id: string): Promise<BillingCycle | null> {
    const entity = await this.repo.findOne({
      where: { id },
      relations: { charges: true },
    });

    return entity ? BillingCyclePersistenceMapper.toDomain(entity) : null;
  }

  async findAll(): Promise<BillingCycle[]> {
    const entities = await this.repo.find({
      order: { closedAt: 'DESC' },
    });

    return entities.map((entity) =>
      BillingCyclePersistenceMapper.toDomain(entity),
    );
  }

  async findChargeRecipients(cycleId: string): Promise<ChargeRecipient[]> {
    const rows = await this.manager
      .createQueryBuilder(ChargeEntity, 'charge')
      .withDeleted()
      .innerJoin('charge.user', 'user')
      .select('charge.id', 'chargeId')
      .addSelect('charge.userId', 'userId')
      .addSelect('user.name', 'userName')
      .addSelect('user.phone', 'phone')
      .addSelect('charge.amount', 'amount')
      .where('charge.billingCycleId = :cycleId', { cycleId })
      .orderBy('user.name', 'ASC')
      .getRawMany<ChargeRecipientRow>();

    return rows.map((row) => ({
      chargeId: row.chargeId,
      userId: row.userId,
      userName: row.userName,
      phone: row.phone ?? null,
      amount: Number(row.amount),
    }));
  }
}
