import { Product } from '@domain/model';

export interface IProductRepository {
  findById(id: string): Promise<Product | null>;
  findByIdForUpdate(id: string): Promise<Product | null>;
  findByIds(ids: string[]): Promise<Product[]>;
  findAll(search?: string): Promise<Product[]>;
  existsByName(name: string, excludeId?: string): Promise<boolean>;
  save(product: Product): Promise<void>;
  softDelete(id: string): Promise<void>;
  decrementStock(id: string, quantity: number): Promise<boolean>;
}
