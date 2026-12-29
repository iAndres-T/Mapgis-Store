'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/auth/session-store';
import { LoadingScreen } from '@/components/ui';

export default function HomePage() {
  const router = useRouter();
  const session = useSession();

  useEffect(() => {
    if (!session.hydrated || session.status === 'loading') return;

    if (session.status === 'unauthenticated') {
      router.replace('/login');
    } else if (session.requiresPasswordChange) {
      router.replace('/first-login');
    } else {
      router.replace(session.role === 'ADMIN' ? '/admin' : '/shop');
    }
  }, [
    session.hydrated,
    session.status,
    session.requiresPasswordChange,
    session.role,
    router,
  ]);

  return <LoadingScreen message="Abriendo Moni Maker Shop..." />;
}
