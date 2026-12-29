import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { IHealthRepository } from '@domain/interface';

@Injectable()
export class TypeOrmHealthRepository implements IHealthRepository {
  constructor(private readonly dataSource: DataSource) {}

  async checkDatabaseConnection(): Promise<boolean> {
    try {
      await this.dataSource.query('SELECT 1');
      return true;
    } catch {
      return false;
    }
  }
}
