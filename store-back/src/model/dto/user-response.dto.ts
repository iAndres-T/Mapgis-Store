import { Role } from '@model/enum';

export interface UserResponse {
  id: string;
  name: string;
  role: Role;
  phone: string | null;
  debt: number;
  mustChangePassword: boolean;
}
