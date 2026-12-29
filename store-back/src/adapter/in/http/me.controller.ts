import { Controller, Get } from '@nestjs/common';
import { CurrentUser, Roles } from '@common/decorators';
import { PurchaseSummary } from '@domain/interface';
import { QueryMyAccountHandler } from '@handler/query-my-account.handler';
import { UserResponse } from '@model/dto';
import { Role } from '@model/enum';
import { type AuthUser } from '@model/interfaces';

@Controller('me')
@Roles(Role.CLIENT)
export class MeController {
  constructor(private readonly myAccount: QueryMyAccountHandler) {}

  @Get()
  getProfile(@CurrentUser() user: AuthUser): Promise<UserResponse> {
    return this.myAccount.getProfile(user.id);
  }

  @Get('purchases')
  listPurchases(@CurrentUser() user: AuthUser): Promise<PurchaseSummary[]> {
    return this.myAccount.listPurchases(user.id);
  }
}
