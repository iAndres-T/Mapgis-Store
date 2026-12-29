import { User } from '@domain/model';
import { UserEntity } from '../entity';

export class UserPersistenceMapper {
  static toDomain(entity: UserEntity): User {
    return User.restore({
      id: entity.id,
      name: entity.name,
      role: entity.role,
      passwordHash: entity.passwordHash,
      mustChangePassword: entity.mustChangePassword,
      phone: entity.phone ?? null,
      debt: entity.debt,
    });
  }

  static toEntity(user: User): Partial<UserEntity> {
    return {
      id: user.id,
      name: user.name,
      role: user.role,
      passwordHash: user.passwordHash,
      mustChangePassword: user.mustChangePassword,
      phone: user.phone,
      debt: user.debt,
    };
  }
}
