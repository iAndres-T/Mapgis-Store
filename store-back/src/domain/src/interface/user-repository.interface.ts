import { Role, User } from '@domain/model';

export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByIdForUpdate(id: string): Promise<User | null>;
  findAll(role?: Role): Promise<User[]>;
  existsByName(name: string, excludeId?: string): Promise<boolean>;
  save(user: User): Promise<void>;
  softDelete(id: string): Promise<void>;
  increaseDebt(id: string, amount: number): Promise<void>;
  findDebtorsForUpdate(): Promise<User[]>;
  resetDebt(ids: string[]): Promise<void>;
}
