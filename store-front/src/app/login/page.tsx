import { Suspense } from 'react';
import { LoginForm } from '@/components/auth';
import { LoadingScreen } from '@/components/ui';

export default function LoginPage() {
  return (
    <Suspense fallback={<LoadingScreen message="Cargando ingreso..." />}>
      <LoginForm />
    </Suspense>
  );
}
