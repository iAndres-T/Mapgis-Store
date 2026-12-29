import { Controller, Get } from '@nestjs/common';
import { Public } from '@common/decorators';
import { GetServerHealthStatusHandler } from '@handler/get-server-health-status.handler';
import { HealthResponseDto } from '@model/dto';

@Controller('health')
export class HealthController {
  constructor(
    private readonly getServerHealthStatusHandler: GetServerHealthStatusHandler,
  ) {}

  @Public()
  @Get()
  check(): Promise<HealthResponseDto> {
    return this.getServerHealthStatusHandler.execute();
  }
}
