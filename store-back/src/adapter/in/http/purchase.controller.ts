import { Body, Controller, Post } from '@nestjs/common';
import { CurrentUser, Roles } from '@common/decorators';
import { RegisterPurchaseHandler } from '@handler/register-purchase.handler';
import { PurchaseResponse, RegisterPurchaseDto } from '@model/dto';
import { Role } from '@model/enum';
import { type AuthUser } from '@model/interfaces';

@Controller('purchases')
export class PurchaseController {
  constructor(private readonly registerPurchase: RegisterPurchaseHandler) {}

  @Post()
  @Roles(Role.CLIENT)
  register(
    @CurrentUser() user: AuthUser,
    @Body() dto: RegisterPurchaseDto,
  ): Promise<PurchaseResponse> {
    return this.registerPurchase.execute(user.id, dto);
  }
}
