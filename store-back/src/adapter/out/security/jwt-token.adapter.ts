import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ITokenService } from '@domain/interface';
import { User } from '@domain/model';

@Injectable()
export class JwtTokenAdapter implements ITokenService {
  constructor(private readonly jwtService: JwtService) {}

  signAccessToken(user: User): Promise<string> {
    return this.jwtService.signAsync(
      { sub: user.id, role: user.role },
      { expiresIn: '8h' },
    );
  }

  signPasswordChangeToken(user: User): Promise<string> {
    return this.jwtService.signAsync(
      { sub: user.id, role: user.role, pwdChange: true },
      { expiresIn: '10m' },
    );
  }
}
