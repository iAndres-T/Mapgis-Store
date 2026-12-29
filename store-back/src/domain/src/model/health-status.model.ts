export type ComponentHealth = 'UP' | 'DOWN';

export interface ServerHealthStatus {
  status: ComponentHealth;
  database: ComponentHealth;
  uptimeSeconds: number;
  timestamp: Date;
}
