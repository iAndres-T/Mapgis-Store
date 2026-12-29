import { ComponentHealth } from '@domain/model';

export interface HealthResponseDto {
  status: ComponentHealth;
  database: ComponentHealth;
  uptimeSeconds: number;
  timestamp: string;
}
