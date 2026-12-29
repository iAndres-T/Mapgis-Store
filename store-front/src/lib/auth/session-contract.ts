export type Role = 'ADMIN' | 'CLIENT';

export interface SessionUser {
  id: string;
  name: string;
  role: Role;
  phone: string | null;
  debt: number;
  mustChangePassword: boolean;
}

export type SessionStatus =
  | 'loading'
  | 'authenticated'
  | 'unauthenticated'
  | 'password_change_required';

export interface SessionState {
  status: SessionStatus;
  user: SessionUser | null;
  role: Role | null;
  userId: string | null;
  requiresPasswordChange: boolean;
  error?: string | null;
}

export interface SessionHeaderProvider {
  getAuthHeaders(): Record<string, string>;
  onUnauthorized?: (context?: { path?: string }) => void;
}
