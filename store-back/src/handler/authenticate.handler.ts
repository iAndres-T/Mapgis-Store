import { Injectable } from '@nestjs/common';
import { AuthenticateUseCase } from '@domain/usecase';
import {
  FirstLoginDto,
  FirstLoginResponseDto,
  LoginDto,
  LoginOptionResponseDto,
  LoginResponseDto,
} from '@model/dto';

@Injectable()
export class AuthenticateHandler {
  constructor(private readonly authenticateUseCase: AuthenticateUseCase) {}

  listLoginOptions(): Promise<LoginOptionResponseDto[]> {
    return this.authenticateUseCase.listLoginOptions();
  }

  login(dto: LoginDto): Promise<LoginResponseDto> {
    return this.authenticateUseCase.login(dto.userId, dto.password);
  }

  async completeFirstLogin(
    userId: string,
    dto: FirstLoginDto,
  ): Promise<FirstLoginResponseDto> {
    const token = await this.authenticateUseCase.completeFirstLogin(
      userId,
      dto.newPassword,
      dto.phone,
    );
    return { token };
  }
}
