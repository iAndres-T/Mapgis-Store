import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class LoginDto {
  @IsUUID('4')
  userId!: string;

  @IsString()
  @IsNotEmpty()
  password!: string;
}
