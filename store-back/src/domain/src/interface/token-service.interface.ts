import { User } from '@domain/model';

// Definido, sin implementar hasta integrar JWT
export interface ITokenService {
  // { sub, role }, 8 h
  signAccessToken(user: User): Promise<string>;

  // { sub, role, pwdChange: true }, 10 min: solo sirve para /auth/first-login
  signPasswordChangeToken(user: User): Promise<string>;
}
