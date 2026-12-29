'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { History, LogOut, ShoppingBag, Store, Wallet } from 'lucide-react';
import { apiClient, type ClientUser } from '@/lib/api';
import { useSession } from '@/lib/auth/session-store';
import { cn, formatCop } from '@/lib/utils';
import { RouteGuard } from '@/components/route-guard';

export function useMeQuery() {
  const session = useSession();

  return useQuery({
    queryKey: ['me', session.userId],
    queryFn: () => apiClient.get<ClientUser>('/me'),
    enabled: session.hydrated && session.role === 'CLIENT' && Boolean(session.userId),
  });
}

export function ClientShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const session = useSession();
  const meQuery = useMeQuery();

  const handleLogout = () => {
    session.clearSession();
    queryClient.clear();
    router.replace('/login');
  };

  const displayName = meQuery.data?.name ?? session.label ?? 'Empleado';
  const debt = meQuery.data?.debt;

  const navItems = [
    { href: '/shop', label: 'Catálogo', icon: ShoppingBag },
    { href: '/me', label: 'Mi saldo', icon: Wallet },
    { href: '/me/purchases', label: 'Historial', icon: History },
  ];

  return (
    <RouteGuard allowedRoles={['CLIENT']}>
      <div className="min-h-screen bg-slate-50 pb-20 sm:pb-8">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <Link
              href="/shop"
              className="flex min-w-0 items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-xl"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                <Store className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                  Moni Maker Shop
                </p>
                <p className="truncate text-xs text-slate-500">{displayName}</p>
              </div>
            </Link>

            <div className="flex items-center gap-2">
              <nav
                aria-label="Navegación principal"
                className="hidden items-center gap-1 sm:flex"
              >
                {navItems.map((item) => {
                  const active = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        'inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                        active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>

              <Link
                href="/me"
                aria-label="Ver mi saldo pendiente"
                className={cn(
                  'inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
                  debt !== undefined && debt > 0
                    ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
                )}
              >
                <Wallet className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {meQuery.isLoading
                    ? 'Saldo...'
                    : debt !== undefined
                      ? formatCop(debt)
                      : 'Mi saldo'}
                </span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                title="Cerrar sesión"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Salir</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-4xl px-4 py-5 sm:px-6">
          {children}
        </main>

        <nav
          aria-label="Navegación móvil"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-xs sm:hidden"
        >
          <div className="mx-auto grid max-w-md grid-cols-3">
            {navItems.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors',
                    active ? 'text-emerald-700' : 'text-slate-500',
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </RouteGuard>
  );
}
