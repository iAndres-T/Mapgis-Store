import { Injectable } from '@nestjs/common';
import { ManageClientsUseCase } from '@domain/usecase';
import { ClientNameDto, UserResponse } from '@model/dto';
import { UserMapper } from '@model/mapper';

@Injectable()
export class ManageClientsHandler {
  constructor(private readonly manageClientsUseCase: ManageClientsUseCase) {}

  async create(dto: ClientNameDto): Promise<UserResponse> {
    const client = await this.manageClientsUseCase.create(dto.name);
    return UserMapper.toResponse(client);
  }

  async list(): Promise<UserResponse[]> {
    const clients = await this.manageClientsUseCase.list();
    return clients.map((client) => UserMapper.toResponse(client));
  }

  async findById(id: string): Promise<UserResponse> {
    const client = await this.manageClientsUseCase.findById(id);
    return UserMapper.toResponse(client);
  }

  async rename(id: string, dto: ClientNameDto): Promise<UserResponse> {
    const client = await this.manageClientsUseCase.rename(id, dto.name);
    return UserMapper.toResponse(client);
  }

  async delete(id: string): Promise<void> {
    await this.manageClientsUseCase.delete(id);
  }

  async resetPassword(id: string): Promise<void> {
    await this.manageClientsUseCase.resetPassword(id);
  }
}
