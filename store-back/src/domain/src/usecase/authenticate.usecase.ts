import {
  InvalidCredentialsException,
  ResourceNotFoundException,
} from '@domain/common';
import {
  IAuthenticateUseCase,
  IPasswordHasher,
  ITokenService,
  IUnitOfWork,
  IUserRepository,
  LoginOption,
  LoginResult,
} from '@domain/interface';
import { Phone, User } from '@domain/model';

export class AuthenticateUseCase implements IAuthenticateUseCase {
  constructor(
    private readonly users: IUserRepository,
    private readonly hasher: IPasswordHasher,
    private readonly tokens: ITokenService,
    private readonly uow: IUnitOfWork,
  ) {}

  async listLoginOptions(): Promise<LoginOption[]> {
    const users = await this.users.findAll();
    return users.map((user) => ({ id: user.id, name: user.name }));
  }

  async login(userId: string, password: string): Promise<LoginResult> {
    const user = await this.users.findById(userId);
    if (!user || !(await this.hasher.compare(password, user.passwordHash))) {
      throw new InvalidCredentialsException();
    }

    if (user.mustChangePassword) {
      return {
        token: await this.tokens.signPasswordChangeToken(user),
        requiresPasswordChange: true,
      };
    }

    return {
      token: await this.tokens.signAccessToken(user),
      requiresPasswordChange: false,
    };
  }

  async completeFirstLogin(
    userId: string,
    newPassword: string,
    phone: string,
  ): Promise<string> {
    User.validateNewPassword(newPassword);
    const parsedPhone = Phone.create(phone);
    const passwordHash = await this.hasher.hash(newPassword);

    return this.uow.run(async ({ users }) => {
      const user = await users.findByIdForUpdate(userId);
      if (!user) {
        throw new ResourceNotFoundException('Usuario', userId);
      }

      user.completeFirstLogin(passwordHash, parsedPhone);
      await users.save(user);
      return this.tokens.signAccessToken(user);
    });
  }
}
