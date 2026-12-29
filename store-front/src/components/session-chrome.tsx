'use client';

import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient, type ClientUser } from '@/lib/api';
import {
  hydrateJwtSession,
  setSessionUser,
  useSession,
} from '@/lib/auth/session-store';

export function SessionChrome({ children }: { children: ReactNode }) {
  const session = useSession();

  useEffect(() => {
    hydrateJwtSession();
  }, []);

  const profileQuery = useQuery({
    queryKey: ['auth-me', session.userId, session.token],
    queryFn: () => apiClient.get<ClientUser>('/auth/me'),
    enabled:
      session.hydrated &&
      session.status === 'authenticated' &&
      !session.requiresPasswordChange &&
      Boolean(session.token),
    staleTime: 60_000,
    retry: false,
  });

  useEffect(() => {
    if (profileQuery.data && session.token) {
      setSessionUser(profileQuery.data);
    }
  }, [profileQuery.data, session.token]);

  return <>{children}</>;
}
