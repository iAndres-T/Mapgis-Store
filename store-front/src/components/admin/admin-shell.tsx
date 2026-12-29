'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  LogOut,
  Package,
  Receipt,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useSession } from '@/lib/auth/session-store';
import { cn } from '@/lib/utils';
import { RouteGuard } from '@/components/route-guard';
import { Badge } from '@/components/ui';

const navItems = [
  { href: '/admin', label: 'Resumen', icon: LayoutDashboard },
  { href: '/admin/products', label: 'Productos', icon: Package },
  { href: '/admin/clients', label: 'Clientes', icon: Users },
  { href: '/admin/billing', label: 'Cobros', icon: Receipt },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const session = useSession();

  const handleLogout = () => {
    session.clearSession();
    queryClient.clear();
    router.replace('/login');
  };

  return (
    <RouteGuard allowedRoles={['ADMIN']}>
      <div className="min-h-screen bg-slate-50">
        <div className="flex min-h-screen w-full flex-col md:flex-row">
          <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white md:sticky md:top-0 md:flex md:h-screen md:flex-col md:justify-between">
            <div className="p-4">
              <Link
                href="/admin"
                className="flex items-center gap-2.5 rounded-xl px-2 py-2"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Mapgis Store
                  </p>
                  <p className="text-xs text-slate-500">Administración</p>
                </div>
              </Link>

              <nav
                aria-label="Menú de administración"
                className="mt-6 flex flex-col gap-1"
              >
                {navItems.map((item) => {
                  const active = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        'flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors',
                        active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="border-t border-slate-100 p-4 space-y-2.5">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="truncate text-xs font-semibold text-slate-900">
                  {session.label || 'Administrador'}
                </p>
                <div className="mt-1">
                  <Badge variant="sky">ADMIN</Badge>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs md:hidden">
              <div className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      Panel Admin
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {session.label || 'Administrador'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="sky">ADMIN</Badge>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Salir</span>
                  </button>
                </div>
              </div>
              <nav
                aria-label="Navegación móvil administrador"
                className="flex gap-1 overflow-x-auto border-t border-slate-100 px-3 py-2"
              >
                {navItems.map((item) => {
                  const active = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        'inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                        active
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-700',
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </header>

            <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8">
              <div className="mx-auto w-full max-w-6xl">{children}</div>
            </main>
          </div>
        </div>
      </div>
    </RouteGuard>
  );
}
