'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Eye,
  EyeOff,
  Lock,
  Search,
  Store,
  User as UserIcon,
} from 'lucide-react';
import {
  ApiClientError,
  apiClient,
  type ClientUser,
  type LoginOption,
  type LoginResult,
} from '@/lib/api';
import { decodeJwtPayload } from '@/lib/auth/jwt';
import { setAuthToken, useSession } from '@/lib/auth/session-store';
import {
  AlertBanner,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  LoadingScreen,
} from '@/components/ui';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const session = useSession();

  const [filterText, setFilterText] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const expiredReason = searchParams.get('reason') === 'expired';

  useEffect(() => {
    if (!session.hydrated) return;
    if (session.status === 'password_change_required') {
      router.replace('/first-login');
    } else if (session.status === 'authenticated') {
      router.replace(session.role === 'ADMIN' ? '/admin' : '/shop');
    }
  }, [session.hydrated, session.status, session.role, router]);

  const usersQuery = useQuery({
    queryKey: ['auth-users'],
    queryFn: () => apiClient.get<LoginOption[]>('/auth/users'),
    staleTime: 30_000,
  });

  const filteredUsers = useMemo(() => {
    const list = usersQuery.data ?? [];
    const q = filterText.trim().toLowerCase();
    if (!q) return list;
    return list.filter((u) => u.name.toLowerCase().includes(q));
  }, [usersQuery.data, filterText]);

  const effectiveUserId = useMemo(() => {
    if (
      selectedUserId &&
      filteredUsers.some((u) => u.id === selectedUserId)
    ) {
      return selectedUserId;
    }
    if (filterText.trim() && filteredUsers.length === 1) {
      return filteredUsers[0].id;
    }
    return '';
  }, [selectedUserId, filteredUsers, filterText]);

  const loginMutation = useMutation({
    mutationFn: async (input: { userId: string; password: string }) => {
      const result = await apiClient.post<LoginResult>('/auth/login', input, {
        skipUnauthorizedHandler: true,
      });

      queryClient.clear();
      setAuthToken(result.token);

      if (!result.requiresPasswordChange) {
        try {
          const profile = await apiClient.get<ClientUser>('/auth/me');
          setAuthToken(result.token, profile);
        } catch {
          // SessionChrome hidratará el perfil si /auth/me falla transitoriamente.
        }
      }

      return result;
    },
    onSuccess: (result) => {
      setFormError(null);
      if (result.requiresPasswordChange) {
        router.replace('/first-login');
        return;
      }
      const payload = decodeJwtPayload(result.token);
      router.replace(payload?.role === 'ADMIN' ? '/admin' : '/shop');
    },
    onError: (err) => {
      if (err instanceof ApiClientError) {
        if (err.status === 429) {
          setFormError(
            'Demasiados intentos de ingreso. Espera un momento antes de volver a intentarlo.',
          );
          return;
        }
        setFormError(err.message);
        return;
      }
      setFormError('No se pudo iniciar sesión. Verifica tu conexión.');
    },
  });

  if (
    !session.hydrated ||
    session.status === 'authenticated' ||
    session.status === 'password_change_required'
  ) {
    return <LoadingScreen message="Verificando sesión..." />;
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!effectiveUserId) {
      setFormError('Selecciona tu nombre de usuario de la lista.');
      return;
    }
    if (!password) {
      setFormError('Ingresa tu contraseña.');
      return;
    }
    setFormError(null);
    loginMutation.mutate({ userId: effectiveUserId, password });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xs">
            <Store className="h-6 w-6" aria-hidden="true" />
          </div>
          <CardTitle className="text-xl">Mapgis Store</CardTitle>
          <CardDescription>
            Selecciona tu nombre e ingresa tu contraseña para continuar.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {expiredReason && !formError && (
            <AlertBanner variant="warning">
              Tu sesión expiró. Inicia sesión nuevamente.
            </AlertBanner>
          )}

          {formError && (
            <AlertBanner variant="error">{formError}</AlertBanner>
          )}

          {usersQuery.isError && (
            <AlertBanner variant="error" title="No se pudieron cargar usuarios">
              {usersQuery.error instanceof Error
                ? usersQuery.error.message
                : 'Verifica que el servidor backend esté en ejecución.'}
            </AlertBanner>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Buscar usuario"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Escribe para filtrar tu nombre..."
              leftAddon={<Search className="h-4 w-4" aria-hidden="true" />}
              disabled={usersQuery.isLoading || loginMutation.isPending}
            />

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="login-user-select"
                className="text-sm font-medium text-slate-700"
              >
                Usuario
              </label>
              <div className="relative flex items-center">
                <span className="pointer-events-none absolute left-3.5 text-slate-400">
                  <UserIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <select
                  id="login-user-select"
                  value={effectiveUserId}
                  onChange={(e) => {
                    setSelectedUserId(e.target.value);
                    setFormError(null);
                  }}
                  disabled={usersQuery.isLoading || loginMutation.isPending}
                  required
                  className="min-h-11 w-full appearance-none rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 shadow-xs transition-colors focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200 disabled:bg-slate-100 disabled:text-slate-500"
                >
                  <option value="">
                    {usersQuery.isLoading
                      ? 'Cargando usuarios...'
                      : filteredUsers.length === 0
                        ? 'No hay usuarios coincidentes'
                        : 'Selecciona tu nombre...'}
                  </option>
                  {filteredUsers.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <Input
              label="Contraseña"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setFormError(null);
              }}
              placeholder="Ingresa tu contraseña"
              autoComplete="current-password"
              leftAddon={<Lock className="h-4 w-4" aria-hidden="true" />}
              rightAddon={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? 'Ocultar contraseña' : 'Ver contraseña'
                  }
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              }
              disabled={loginMutation.isPending}
              required
            />

            <Button
              type="submit"
              fullWidth
              size="lg"
              loading={loginMutation.isPending}
              disabled={usersQuery.isLoading}
            >
              Ingresar
            </Button>
          </form>

          <p className="text-center text-xs text-slate-500">
            ¿Es tu primer ingreso? Usa la clave inicial{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700">
              12345*
            </code>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
