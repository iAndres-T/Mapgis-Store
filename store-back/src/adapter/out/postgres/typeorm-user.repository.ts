import { EntityManager, Repository } from 'typeorm';
import { IUserRepository } from '@domain/interface';
import { Role, User } from '@domain/model';
import { UserEntity } from './entity';
import { UserPersistenceMapper } from './mapper';

export class TypeOrmUserRepository implements IUserRepository {
  private readonly repo: Repository<UserEntity>;

  constructor(private readonly manager: EntityManager) {
    this.repo = manager.getRepository(UserEntity);
  }

  async findById(id: string): Promise<User | null> {
    const entity = await this.repo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.id = :id', { id })
      .getOne();

    return entity ? UserPersistenceMapper.toDomain(entity) : null;
  }

  async findByIdForUpdate(id: string): Promise<User | null> {
    const entity = await this.repo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .setLock('pessimistic_write')
      .where('user.id = :id', { id })
      .getOne();

    return entity ? UserPersistenceMapper.toDomain(entity) : null;
  }

  async findAll(role?: Role): Promise<User[]> {
    const qb = this.repo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .orderBy('user.name', 'ASC');

    if (role !== undefined) {
      qb.where('user.role = :role', { role });
    }

    const entities = await qb.getMany();
    return entities.map((entity) => UserPersistenceMapper.toDomain(entity));
  }

  async existsByName(name: string, excludeId?: string): Promise<boolean> {
    const qb = this.repo
      .createQueryBuilder('user')
      .where('user.name = :name', { name });

    if (excludeId) {
      qb.andWhere('user.id != :excludeId', { excludeId });
    }

    return qb.getExists();
  }

  async save(user: User): Promise<void> {
    await this.repo.save(UserPersistenceMapper.toEntity(user));
  }

  async softDelete(id: string): Promise<void> {
    await this.repo.softDelete(id);
  }

  async increaseDebt(id: string, amount: number): Promise<void> {
    await this.repo
      .createQueryBuilder()
      .update(UserEntity)
      .set({ debt: () => '"debt" + :amount' })
      .where('id = :id', { id, amount })
      .execute();
  }

  async findDebtorsForUpdate(): Promise<User[]> {
    const entities = await this.repo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .setLock('pessimistic_write')
      .where('user.debt > 0')
      .orderBy('user.id', 'ASC')
      .getMany();

    return entities.map((entity) => UserPersistenceMapper.toDomain(entity));
  }

  async resetDebt(ids: string[]): Promise<void> {
    if (ids.length === 0) return;

    await this.repo
      .createQueryBuilder()
      .update(UserEntity)
      .set({ debt: 0 })
      .where('id IN (:...ids)', { ids })
      .execute();
  }
}
