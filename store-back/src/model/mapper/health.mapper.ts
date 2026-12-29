import { ServerHealthStatus } from '@domain/model';
import { HealthResponseDto } from '@model/dto';

export class HealthMapper {
  static toResponse(health: ServerHealthStatus): HealthResponseDto {
    return {
      status: health.status,
      database: health.database,
      uptimeSeconds: health.uptimeSeconds,
      timestamp: health.timestamp.toISOString(),
    };
  }
}
