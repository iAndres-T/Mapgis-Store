// Definido, sin implementar hasta integrar JWT

export interface LoginOption {
  id: string;
  name: string;
}

export interface LoginResult {
  token: string;
  requiresPasswordChange: boolean;
}

export interface IAuthenticateUseCase {
  listLoginOptions(): Promise<LoginOption[]>;
  login(userId: string, password: string): Promise<LoginResult>;
  completeFirstLogin(
    userId: string,
    newPassword: string,
    phone: string,
  ): Promise<string>;
}
