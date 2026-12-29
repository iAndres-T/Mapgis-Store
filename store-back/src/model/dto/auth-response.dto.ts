export interface LoginOptionResponseDto {
  id: string;
  name: string;
}

export interface LoginResponseDto {
  token: string;
  requiresPasswordChange: boolean;
}

export interface FirstLoginResponseDto {
  token: string;
}
