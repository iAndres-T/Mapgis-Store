'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  History,
  Phone,
  ShoppingBag,
  Wallet,
} from 'lucide-react';
import { apiClient, type PurchaseSummary } from '@/lib/api';
import { useSession } from '@/lib/auth/session-store';
import {
  formatBogotaDateTime,
  formatCop,
  formatPhoneDisplay,
} from '@/lib/utils';
import {
  AlertBanner,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Spinner,
} from '@/components/ui';
import { ClientShell, useMeQuery } from '@/components/client';

export default function MePage() {
  const session = useSession();
  const meQuery = useMeQuery();
  const purchasesQuery = useQuery({
    queryKey: ['my-purchases', session.userId],
    queryFn: () => apiClient.get<PurchaseSummary[]>('/me/purchases'),
    enabled:
      session.hydrated && session.role === 'CLIENT' && Boolean(session.userId),
  });

  const user = meQuery.data;
  const recentPurchases = (purchasesQuery.data ?? []).slice(0, 3);

  return (
    <ClientShell>
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Mi cuenta
          </h1>
          <p className="text-sm text-slate-500">
            Consulta tu saldo acumulado para la quincena y tus últimas compras.
          </p>
        </div>

        {meQuery.isLoading ? (
          <div className="flex justify-center py-12">
            <Spinner size="lg" label="Cargando perfil..." />
          </div>
        ) : meQuery.isError ? (
          <AlertBanner variant="error" title="No se pudo cargar tu cuenta">
            {meQuery.error instanceof Error
              ? meQuery.error.message
              : 'Error consultando /api/me.'}
          </AlertBanner>
        ) : user ? (
          <>
            <Card
              className={
                user.debt > 0
                  ? 'border-amber-300 bg-gradient-to-br from-amber-50 to-white'
                  : 'border-emerald-200 bg-gradient-to-br from-emerald-50 to-white'
              }
            >
              <CardContent className="space-y-4 pt-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                      Saldo por pagar (quincena)
                    </p>
                    <p className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                      {formatCop(user.debt)}
                    </p>
                  </div>
                  <div
                    className={
                      user.debt > 0
                        ? 'flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700'
                        : 'flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700'
                    }
                  >
                    <Wallet className="h-6 w-6" aria-hidden="true" />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
                  <span className="font-semibold text-slate-900">
                    {user.name}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    {user.phone
                      ? formatPhoneDisplay(user.phone)
                      : 'Sin registrar'}
                  </span>
                </div>

                <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                  <Link
                    href="/shop"
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700"
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    <span>Ir al catálogo</span>
                  </Link>
                  <Link
                    href="/me/purchases"
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <History className="h-4 w-4" aria-hidden="true" />
                    <span>Ver historial completo</span>
                  </Link>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>Compras recientes</CardTitle>
                <Link
                  href="/me/purchases"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                >
                  <span>Ver todas</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardHeader>
              <CardContent>
                {purchasesQuery.isLoading ? (
                  <div className="flex justify-center py-6">
                    <Spinner />
                  </div>
                ) : recentPurchases.length === 0 ? (
                  <EmptyState
                    title="Aún no tienes compras"
                    description="Cuando registres una compra aparecerá aquí."
                  />
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {recentPurchases.map((purchase) => (
                      <li
                        key={purchase.id}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge
                              variant={
                                purchase.paymentMethod === 'PAID'
                                  ? 'emerald'
                                  : 'amber'
                              }
                            >
                              {purchase.paymentMethod === 'PAID'
                                ? 'Nequi / Efectivo'
                                : 'Fiado'}
                            </Badge>
                            <Badge
                              variant={
                                purchase.status === 'SETTLED'
                                  ? 'emerald'
                                  : 'amber'
                              }
                            >
                              {purchase.status === 'SETTLED'
                                ? 'Saldado'
                                : 'Pendiente'}
                            </Badge>
                          </div>
                          <p className="mt-1 truncate text-xs text-slate-500">
                            {formatBogotaDateTime(purchase.createdAt)} ·{' '}
                            {purchase.items
                              .map((i) => `${i.quantity}× ${i.productName}`)
                              .join(', ')}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-bold text-slate-900">
                          {formatCop(purchase.total)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>
    </ClientShell>
  );
}
