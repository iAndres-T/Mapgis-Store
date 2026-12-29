'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { Role } from '@/lib/auth/session-contract';
import { useSession } from '@/lib/auth/session-store';
import { LoadingScreen } from '@/components/ui';

export interface RouteGuardProps {
  children: ReactNode;
  allowedRoles?: Role[];
  requirePasswordChange?: boolean;
}

export function RouteGuard({
  children,
  allowedRoles,
  requirePasswordChange = false,
}: RouteGuardProps) {
  const router = useRouter();
  const session = useSession();

  const isLoading = !session.hydrated || session.status === 'loading';
  const isUnauthenticated = session.status === 'unauthenticated';
  const needsPwdChange = session.requiresPasswordChange;
  const wrongRole =
    Boolean(allowedRoles?.length) &&
    (!session.role || !allowedRoles?.includes(session.role));

  let redirectTarget: string | null = null;
  if (!isLoading) {
    if (isUnauthenticated) {
      redirectTarget = '/login';
    } else if (needsPwdChange && !requirePasswordChange) {
      redirectTarget = '/first-login';
    } else if (!needsPwdChange && requirePasswordChange) {
      redirectTarget = session.role === 'ADMIN' ? '/admin' : '/shop';
    } else if (wrongRole) {
      redirectTarget = session.role === 'ADMIN' ? '/admin' : '/shop';
    }
  }

  useEffect(() => {
    if (redirectTarget) {
      router.replace(redirectTarget);
    }
  }, [redirectTarget, router]);

  if (isLoading || redirectTarget) {
    return <LoadingScreen message="Verificando sesión..." />;
  }

  return <>{children}</>;
}

export const RequireAuth = RouteGuard;
