'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Clock, Receipt, ShoppingBag } from 'lucide-react';
import { apiClient, type PurchaseSummary } from '@/lib/api';
import { useSession } from '@/lib/auth/session-store';
import { formatBogotaDateTime, formatCop } from '@/lib/utils';
import {
  AlertBanner,
  Badge,
  Card,
  CardContent,
  EmptyState,
  Spinner,
} from '@/components/ui';
import { ClientShell } from '@/components/client';

export default function MyPurchasesPage() {
  const session = useSession();

  const purchasesQuery = useQuery({
    queryKey: ['my-purchases', session.userId],
    queryFn: () => apiClient.get<PurchaseSummary[]>('/me/purchases'),
    enabled:
      session.hydrated && session.role === 'CLIENT' && Boolean(session.userId),
  });

  const purchases = purchasesQuery.data ?? [];

  return (
    <ClientShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <Link
              href="/me"
              className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver a mi cuenta
            </Link>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Historial de compras
            </h1>
          </div>
        </div>

        {purchasesQuery.isLoading ? (
          <div className="flex justify-center py-12">
            <Spinner size="lg" label="Cargando historial..." />
          </div>
        ) : purchasesQuery.isError ? (
          <AlertBanner variant="error" title="No se pudo cargar tu historial">
            {purchasesQuery.error instanceof Error
              ? purchasesQuery.error.message
              : 'Error consultando /api/me/purchases.'}
          </AlertBanner>
        ) : purchases.length === 0 ? (
          <EmptyState
            icon={<Receipt className="h-6 w-6" aria-hidden="true" />}
            title="Sin compras registradas"
            description="Tus compras por Nequi, efectivo o fiadas aparecerán aquí con todo el detalle."
            action={
              <Link
                href="/shop"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <ShoppingBag className="h-4 w-4" />
                Ir al catálogo
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {purchases.map((purchase) => (
              <Card key={purchase.id}>
                <CardContent className="space-y-3 pt-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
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
                            purchase.status === 'SETTLED' ? 'emerald' : 'amber'
                          }
                        >
                          {purchase.status === 'SETTLED'
                            ? 'SETTLED'
                            : 'PENDING'}
                        </Badge>
                      </div>
                      <p className="flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatBogotaDateTime(purchase.createdAt)}
                      </p>
                    </div>

                    <span className="text-lg font-bold text-slate-900">
                      {formatCop(purchase.total)}
                    </span>
                  </div>

                  <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-1">
                    {purchase.items.map((item, idx) => (
                      <li
                        key={`${purchase.id}-${item.productId}-${idx}`}
                        className="flex items-center justify-between gap-2 py-2 text-xs text-slate-700"
                      >
                        <span className="min-w-0 truncate">
                          <strong className="font-semibold text-slate-900">
                            {item.quantity}×
                          </strong>{' '}
                          {item.productName}{' '}
                          <span className="text-slate-400">
                            ({formatCop(item.unitPrice)})
                          </span>
                        </span>
                        <span className="shrink-0 font-semibold text-slate-900">
                          {formatCop(item.unitPrice * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </ClientShell>
  );
}
