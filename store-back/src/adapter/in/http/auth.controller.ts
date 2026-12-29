import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AllowPasswordChange, CurrentUser, Public } from '@common/decorators';
import { LoginThrottlerGuard } from '@common/guards';
import { AuthenticateHandler } from '@handler/authenticate.handler';
import { QueryMyAccountHandler } from '@handler/query-my-account.handler';
import {
  FirstLoginDto,
  FirstLoginResponseDto,
  LoginDto,
  LoginOptionResponseDto,
  LoginResponseDto,
  UserResponse,
} from '@model/dto';
import { type AuthUser } from '@model/interfaces';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authenticate: AuthenticateHandler,
    private readonly myAccount: QueryMyAccountHandler,
  ) {}

  @Public()
  @Get('users')
  listLoginOptions(): Promise<LoginOptionResponseDto[]> {
    return this.authenticate.listLoginOptions();
  }

  @Public()
  @UseGuards(LoginThrottlerGuard)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto): Promise<LoginResponseDto> {
    return this.authenticate.login(dto);
  }

  @AllowPasswordChange()
  @Post('first-login')
  @HttpCode(HttpStatus.OK)
  completeFirstLogin(
    @CurrentUser() user: AuthUser,
    @Body() dto: FirstLoginDto,
  ): Promise<FirstLoginResponseDto> {
    return this.authenticate.completeFirstLogin(user.id, dto);
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser): Promise<UserResponse> {
    return this.myAccount.getProfile(user.id);
  }
}
