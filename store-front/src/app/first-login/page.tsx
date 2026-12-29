'use client';

import { FirstLoginForm } from '@/components/auth';
import { RouteGuard } from '@/components/route-guard';

export default function FirstLoginPage() {
  return (
    <RouteGuard requirePasswordChange>
      <FirstLoginForm />
    </RouteGuard>
  );
}
