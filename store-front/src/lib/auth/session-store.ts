'use client';

import { useSyncExternalStore } from 'react';
import { decodeJwtPayload, isTokenExpired, type JwtPayload } from './jwt';
import type {
  SessionHeaderProvider,
  SessionState,
  SessionStatus,
  SessionUser,
} from './session-contract';

const TOKEN_STORAGE_KEY = 'mapgis_store_token';

interface InternalJwtStoreState {
  hydrated: boolean;
  token: string | null;
  payload: JwtPayload | null;
  user: SessionUser | null;
  error: string | null;
}

const DEFAULT_STATE: InternalJwtStoreState = {
  hydrated: false,
  token: null,
  payload: null,
  user: null,
  error: null,
};

let currentState: InternalJwtStoreState = DEFAULT_STATE;
const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function readStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredToken(token: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (token === null) {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    } else {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
  } catch {
    // Ignorar errores de almacenamiento (modo privado/cuota)
  }
}

function parseValidToken(rawToken: string | null): {
  token: string;
  payload: JwtPayload;
} | null {
  if (!rawToken) return null;
  const payload = decodeJwtPayload(rawToken);
  if (!payload || isTokenExpired(payload)) {
    return null;
  }
  return { token: rawToken, payload };
}

export function hydrateJwtSession() {
  if (typeof window === 'undefined' || currentState.hydrated) return;
  const valid = parseValidToken(readStoredToken());
  if (!valid) {
    writeStoredToken(null);
    currentState = {
      hydrated: true,
      token: null,
      payload: null,
      user: null,
      error: null,
    };
  } else {
    currentState = {
      hydrated: true,
      token: valid.token,
      payload: valid.payload,
      user: null,
      error: null,
    };
  }
  emitChange();
}

export function setAuthToken(
  token: string,
  user: SessionUser | null = null,
) {
  const valid = parseValidToken(token);
  if (!valid) {
    clearSession();
    return;
  }

  writeStoredToken(valid.token);
  currentState = {
    hydrated: true,
    token: valid.token,
    payload: valid.payload,
    user,
    error: null,
  };
  emitChange();
}

export function setSessionUser(user: SessionUser | null) {
  if (!currentState.token) return;
  currentState = {
    ...currentState,
    user,
    error: null,
  };
  emitChange();
}

export function clearSession() {
  writeStoredToken(null);
  currentState = {
    hydrated: true,
    token: null,
    payload: null,
    user: null,
    error: null,
  };
  emitChange();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): InternalJwtStoreState {
  return currentState;
}

function getServerSnapshot(): InternalJwtStoreState {
  return DEFAULT_STATE;
}

function toSessionState(state: InternalJwtStoreState): SessionState {
  if (!state.hydrated) {
    return {
      status: 'loading',
      user: null,
      role: null,
      userId: null,
      requiresPasswordChange: false,
      error: null,
    };
  }

  const valid =
    state.token && state.payload && !isTokenExpired(state.payload)
      ? { token: state.token, payload: state.payload }
      : null;

  if (!valid) {
    return {
      status: 'unauthenticated',
      user: null,
      role: null,
      userId: null,
      requiresPasswordChange: false,
      error: state.error,
    };
  }

  const status: SessionStatus = valid.payload.pwdChange
    ? 'password_change_required'
    : 'authenticated';

  const role = state.user?.role ?? valid.payload.role;
  const userId = state.user?.id ?? valid.payload.sub;

  return {
    status,
    user: state.user,
    role,
    userId,
    requiresPasswordChange: valid.payload.pwdChange,
    error: state.error,
  };
}

export function useSession(): SessionState & {
  hydrated: boolean;
  token: string | null;
  label: string;
  setAuthToken: typeof setAuthToken;
  setSessionUser: typeof setSessionUser;
  clearSession: typeof clearSession;
} {
  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const session = toSessionState(snapshot);

  const label =
    session.user?.name ??
    (session.role === 'ADMIN' ? 'Administrador' : 'Empleado');

  return {
    ...session,
    hydrated: snapshot.hydrated,
    token: snapshot.token,
    label,
    setAuthToken,
    setSessionUser,
    clearSession,
  };
}

export const sessionHeaderProvider: SessionHeaderProvider = {
  getAuthHeaders(): Record<string, string> {
    const rawToken = currentState.hydrated
      ? currentState.token
      : readStoredToken();
    const valid = parseValidToken(rawToken);
    if (!valid) {
      return {};
    }
    return {
      Authorization: `Bearer ${valid.token}`,
    };
  },
  onUnauthorized(context) {
    if (context?.path === '/auth/login') {
      return;
    }
    clearSession();
    if (
      typeof window !== 'undefined' &&
      window.location.pathname !== '/login'
    ) {
      window.location.assign('/login?reason=expired');
    }
  },
};
