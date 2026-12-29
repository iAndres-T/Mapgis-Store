import { EntityManager, In, Repository } from 'typeorm';
import { IProductRepository } from '@domain/interface';
import { Product } from '@domain/model';
import { ProductEntity } from './entity';
import { ProductPersistenceMapper } from './mapper';

export class TypeOrmProductRepository implements IProductRepository {
  private readonly repo: Repository<ProductEntity>;

  constructor(private readonly manager: EntityManager) {
    this.repo = manager.getRepository(ProductEntity);
  }

  async findById(id: string): Promise<Product | null> {
    const entity = await this.repo.findOneBy({ id });
    return entity ? ProductPersistenceMapper.toDomain(entity) : null;
  }

  async findByIdForUpdate(id: string): Promise<Product | null> {
    const entity = await this.repo
      .createQueryBuilder('product')
      .setLock('pessimistic_write')
      .where('product.id = :id', { id })
      .getOne();

    return entity ? ProductPersistenceMapper.toDomain(entity) : null;
  }

  async findByIds(ids: string[]): Promise<Product[]> {
    if (ids.length === 0) return [];

    const entities = await this.repo.findBy({ id: In(ids) });
    return entities.map((entity) => ProductPersistenceMapper.toDomain(entity));
  }

  async findAll(search?: string): Promise<Product[]> {
    const qb = this.repo
      .createQueryBuilder('product')
      .orderBy('product.name', 'ASC');

    if (search) {
      qb.where('product.name ILIKE :search', { search: `%${search}%` });
    }

    const entities = await qb.getMany();
    return entities.map((entity) => ProductPersistenceMapper.toDomain(entity));
  }

  async existsByName(name: string, excludeId?: string): Promise<boolean> {
    const qb = this.repo
      .createQueryBuilder('product')
      .where('product.name = :name', { name });

    if (excludeId) {
      qb.andWhere('product.id != :excludeId', { excludeId });
    }

    return qb.getExists();
  }

  async save(product: Product): Promise<void> {
    await this.repo.save(ProductPersistenceMapper.toEntity(product));
  }

  async softDelete(id: string): Promise<void> {
    await this.repo.softDelete(id);
  }

  async decrementStock(id: string, quantity: number): Promise<boolean> {
    const result = await this.repo
      .createQueryBuilder()
      .update(ProductEntity)
      .set({ stock: () => '"stock" - :qty' })
      .where('id = :id AND stock >= :qty AND deleted_at IS NULL', {
        id,
        qty: quantity,
      })
      .execute();

    return (result.affected ?? 0) > 0;
  }
}
