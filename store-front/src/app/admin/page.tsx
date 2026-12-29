'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CalendarClock,
  Package,
  Receipt,
  Users,
  Wallet,
} from 'lucide-react';
import {
  apiClient,
  type BillingCycle,
  type ClientUser,
  type Product,
} from '@/lib/api';
import { formatBogotaDate, formatCop } from '@/lib/utils';
import {
  AlertBanner,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Spinner,
} from '@/components/ui';
import { AdminShell } from '@/components/admin';

export default function AdminDashboardPage() {
  const productsQuery = useQuery({
    queryKey: ['products', ''],
    queryFn: () => apiClient.get<Product[]>('/products'),
  });

  const clientsQuery = useQuery({
    queryKey: ['clients'],
    queryFn: () => apiClient.get<ClientUser[]>('/clients'),
  });

  const cyclesQuery = useQuery({
    queryKey: ['billing-cycles'],
    queryFn: () => apiClient.get<BillingCycle[]>('/billing-cycles'),
  });

  const products = productsQuery.data ?? [];
  const clients = clientsQuery.data ?? [];
  const cycles = cyclesQuery.data ?? [];

  const outOfStockCount = products.filter((p) => p.stock <= 0).length;
  const debtors = clients.filter((c) => c.debt > 0);
  const totalPendingDebt = debtors.reduce((sum, c) => sum + c.debt, 0);
  const lastCycle = cycles[0] ?? null;

  const isLoading =
    productsQuery.isLoading || clientsQuery.isLoading || cyclesQuery.isLoading;
  const firstError =
    productsQuery.error ?? clientsQuery.error ?? cyclesQuery.error;

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Resumen general
          </h1>
          <p className="text-sm text-slate-500">
            Estado actual de la alacena, empleados con saldo y cierres de
            quincena.
          </p>
        </div>

        {firstError && (
          <AlertBanner variant="error" title="Error cargando métricas">
            {firstError instanceof Error
              ? firstError.message
              : 'No se pudo consultar la información del servidor.'}
          </AlertBanner>
        )}

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Spinner size="lg" label="Cargando resumen..." />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardContent className="pt-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                      Productos activos
                    </span>
                    <Package className="h-4 w-4 text-emerald-600" />
                  </div>
                  <p className="mt-2 text-2xl font-extrabold text-slate-900">
                    {products.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {outOfStockCount === 0
                      ? 'Todos con stock disponible'
                      : `${outOfStockCount} agotado${outOfStockCount === 1 ? '' : 's'}`}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                      Clientes
                    </span>
                    <Users className="h-4 w-4 text-sky-600" />
                  </div>
                  <p className="mt-2 text-2xl font-extrabold text-slate-900">
                    {clients.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {debtors.length} con saldo pendiente
                  </p>
                </CardContent>
              </Card>

              <Card className="border-amber-200 bg-amber-50/40">
                <CardContent className="pt-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tracking-wide text-amber-800 uppercase">
                      Por cobrar total
                    </span>
                    <Wallet className="h-4 w-4 text-amber-600" />
                  </div>
                  <p className="mt-2 text-2xl font-extrabold text-slate-900">
                    {formatCop(totalPendingDebt)}
                  </p>
                  <p className="mt-1 text-xs text-amber-800">
                    Acumulado de quincena actual
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                      Último cierre
                    </span>
                    <CalendarClock className="h-4 w-4 text-slate-500" />
                  </div>
                  <p className="mt-2 text-xl font-extrabold text-slate-900">
                    {lastCycle ? formatCop(lastCycle.totalAmount) : 'Sin cierres'}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {lastCycle
                      ? formatBogotaDate(lastCycle.closedAt)
                      : 'Aún no se ha cerrado quincena'}
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle>Gestionar productos</CardTitle>
                  <CardDescription>
                    Agrega productos, actualiza precios o repón stock.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Link
                    href="/admin/products"
                    className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline"
                  >
                    <span>Ir a Productos</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Gestionar clientes</CardTitle>
                  <CardDescription>
                    Crea empleados, consulta su saldo o restablece su clave a{' '}
                    <code>12345*</code>.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Link
                    href="/admin/clients"
                    className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline"
                  >
                    <span>Ir a Clientes</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Cierre y cobros WhatsApp</CardTitle>
                  <CardDescription>
                    Ejecuta &ldquo;Notificar Cobro&rdquo; y envía recordatorios
                    por WhatsApp.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Link
                    href="/admin/billing"
                    className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline"
                  >
                    <Receipt className="h-4 w-4" />
                    <span>Ir a Cobros</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}
