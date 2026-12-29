import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { Roles } from '@common/decorators';
import { ManageClientsHandler } from '@handler/manage-clients.handler';
import { ClientNameDto, UserResponse } from '@model/dto';
import { Role } from '@model/enum';

@Controller('clients')
@Roles(Role.ADMIN)
export class ClientController {
  constructor(private readonly clients: ManageClientsHandler) {}

  @Post()
  create(@Body() dto: ClientNameDto): Promise<UserResponse> {
    return this.clients.create(dto);
  }

  @Get()
  list(): Promise<UserResponse[]> {
    return this.clients.list();
  }

  @Get(':id')
  findById(@Param('id', ParseUUIDPipe) id: string): Promise<UserResponse> {
    return this.clients.findById(id);
  }

  @Patch(':id')
  rename(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ClientNameDto,
  ): Promise<UserResponse> {
    return this.clients.rename(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.clients.delete(id);
  }

  @Post(':id/reset-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  resetPassword(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.clients.resetPassword(id);
  }
}
