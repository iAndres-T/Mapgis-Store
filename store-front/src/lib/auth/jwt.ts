import type { Role } from './session-contract';

export interface JwtPayload {
  sub: string;
  role: Role;
  pwdChange: boolean;
  exp?: number;
  iat?: number;
}

function decodeBase64Url(segment: string): string | null {
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLength);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

export function decodeJwtPayload(token: string): JwtPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1]) {
    return null;
  }

  const jsonText = decodeBase64Url(parts[1]);
  if (!jsonText) {
    return null;
  }

  try {
    const raw = JSON.parse(jsonText) as Record<string, unknown>;
    if (
      typeof raw.sub !== 'string' ||
      raw.sub.trim().length === 0 ||
      (raw.role !== 'ADMIN' && raw.role !== 'CLIENT')
    ) {
      return null;
    }

    return {
      sub: raw.sub,
      role: raw.role,
      pwdChange: Boolean(raw.pwdChange),
      exp: typeof raw.exp === 'number' ? raw.exp : undefined,
      iat: typeof raw.iat === 'number' ? raw.iat : undefined,
    };
  } catch {
    return null;
  }
}

export function isTokenExpired(
  payload: JwtPayload,
  skewSeconds = 10,
): boolean {
  if (typeof payload.exp !== 'number') {
    return false;
  }
  const nowSeconds = Math.floor(Date.now() / 1000);
  return nowSeconds >= payload.exp - skewSeconds;
}
