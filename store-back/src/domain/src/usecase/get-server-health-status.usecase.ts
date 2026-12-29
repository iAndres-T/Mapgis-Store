import { IHealthRepository } from '@domain/interface';
import { ServerHealthStatus } from '@domain/model';

export class GetServerHealthStatusUseCase {
  constructor(private readonly healthRepository: IHealthRepository) {}

  async execute(): Promise<ServerHealthStatus> {
    const isDatabaseUp = await this.healthRepository.checkDatabaseConnection();

    return {
      status: isDatabaseUp ? 'UP' : 'DOWN',
      database: isDatabaseUp ? 'UP' : 'DOWN',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date(),
    };
  }
}
