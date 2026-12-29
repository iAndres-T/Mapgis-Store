import { Injectable } from '@nestjs/common';
import { GetServerHealthStatusUseCase } from '@domain/usecase';
import { HealthResponseDto } from '@model/dto';
import { HealthMapper } from '@model/mapper';

@Injectable()
export class GetServerHealthStatusHandler {
  constructor(
    private readonly getServerHealthStatusUseCase: GetServerHealthStatusUseCase,
  ) {}

  async execute(): Promise<HealthResponseDto> {
    const status = await this.getServerHealthStatusUseCase.execute();
    return HealthMapper.toResponse(status);
  }
}
